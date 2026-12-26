//! Keypatter: menu bar app that plays a mechanical switch sound for every key press.
//! Only the key code is looked at, to pick a sound. Nothing is stored or sent.
mod sound;

use std::cell::{Cell, OnceCell};
use std::ffi::c_void;
use std::ptr::NonNull;
use std::sync::mpsc::{channel, Sender};
use std::time::{Duration, Instant};

use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use objc2::rc::Retained;
use objc2::runtime::AnyObject;
use objc2::{define_class, msg_send, sel, DefinedClass, MainThreadMarker, MainThreadOnly};
use objc2_app_kit::*;
use objc2_core_foundation::{kCFRunLoopCommonModes, CFMachPort, CFRetained, CFRunLoop};
use objc2_core_graphics::*;
use objc2_foundation::{
    ns_string, NSObject, NSPoint, NSRect, NSSize, NSString, NSTimer, NSUserDefaults,
};
use objc2_service_management::{SMAppService, SMAppServiceStatus};

/// A running audio stream keeps the Mac awake, so pause it when nobody is typing.
const IDLE: Duration = Duration::from_secs(20);

type Hit = (usize, f32); // sound index, gain

struct State {
    stream: cpal::Stream,
    hits: Sender<Hit>,
    playing: Cell<bool>,
    last_key: Cell<Instant>,
    enabled: Cell<bool>,
    volume: Cell<f32>,
    switch: Cell<usize>,
    tap: OnceCell<CFRetained<CFMachPort>>,
    status_item: OnceCell<Retained<NSStatusItem>>,
}

define_class!(
    #[unsafe(super(NSObject))]
    #[thread_kind = MainThreadOnly]
    #[ivars = State]
    struct App;

    impl App {
        #[unsafe(method(toggle:))]
        fn toggle(&self, _item: &NSMenuItem) {
            self.ivars().enabled.set(!self.ivars().enabled.get());
        }

        #[unsafe(method(pickSwitch:))]
        fn pick_switch(&self, item: &NSMenuItem) {
            let i = item.tag();
            self.ivars().switch.set(i as usize);
            NSUserDefaults::standardUserDefaults().setInteger_forKey(i, ns_string!("switch"));
            self.key(0, true); // preview
        }

        #[unsafe(method(toggleLogin:))]
        fn toggle_login(&self, _item: &NSMenuItem) {
            let service = unsafe { SMAppService::mainAppService() };
            let result = unsafe {
                if service.status() == SMAppServiceStatus::Enabled {
                    service.unregisterAndReturnError()
                } else {
                    service.registerAndReturnError()
                }
            };
            if let Err(e) = result {
                eprintln!("launch at login: {}", e.localizedDescription());
            }
            // The user turned it off in System Settings before: only they can turn it back on.
            if unsafe { service.status() } == SMAppServiceStatus::RequiresApproval {
                unsafe { SMAppService::openSystemSettingsLoginItems() };
            }
        }

        /// AppKit calls this for each of our items whenever a menu opens: refresh the checkmarks.
        #[unsafe(method(validateMenuItem:))]
        fn validate_menu_item(&self, item: &NSMenuItem) -> bool {
            let s = self.ivars();
            let action = item.action();
            let on = if action == Some(sel!(toggle:)) {
                s.enabled.get()
            } else if action == Some(sel!(pickSwitch:)) {
                item.tag() as usize == s.switch.get()
            } else {
                unsafe { SMAppService::mainAppService().status() == SMAppServiceStatus::Enabled }
            };
            item.setState(if on { NSControlStateValueOn } else { NSControlStateValueOff });
            true
        }

        #[unsafe(method(volume:))]
        fn volume(&self, slider: &NSSlider) {
            let v = slider.floatValue();
            self.ivars().volume.set(v);
            NSUserDefaults::standardUserDefaults().setFloat_forKey(v, ns_string!("volume"));
        }

        #[unsafe(method(tick:))]
        fn tick(&self, _timer: &NSTimer) {
            self.install_tap(); // no-op once installed; otherwise waits for the permission
            let s = self.ivars();
            if s.playing.get() && s.last_key.get().elapsed() > IDLE && s.stream.pause().is_ok() {
                s.playing.set(false);
            }
        }
    }
);

impl App {
    fn new(mtm: MainThreadMarker, state: State) -> Retained<Self> {
        let this = Self::alloc(mtm).set_ivars(state);
        unsafe { msg_send![super(this), init] }
    }

    fn key(&self, keycode: usize, down: bool) {
        let s = self.ivars();
        if !s.enabled.get() {
            return;
        }
        s.last_key.set(Instant::now());
        if !s.playing.get() {
            match s.stream.play() {
                Ok(()) => s.playing.set(true),
                Err(e) => return eprintln!("audio: {e}"),
            }
        }
        let _ = s.hits.send((sound::index(s.switch.get(), keycode, down), s.volume.get()));
    }

    fn install_tap(&self) {
        let s = self.ivars();
        if s.tap.get().is_some() || !CGPreflightListenEventAccess() {
            return;
        }
        let mask = [CGEventType::KeyDown, CGEventType::KeyUp, CGEventType::FlagsChanged]
            .iter()
            .fold(0, |m, t| m | 1u64 << t.0);
        // SAFETY: `self` lives until the process exits (see main), and the callback runs on this run loop.
        let tap = unsafe {
            CGEvent::tap_create(
                CGEventTapLocation::SessionEventTap,
                CGEventTapPlacement::TailAppendEventTap,
                CGEventTapOptions::ListenOnly,
                mask,
                Some(on_event),
                self as *const Self as *mut c_void,
            )
        };
        let Some(tap) = tap else { return };
        let source = CFMachPort::new_run_loop_source(None, Some(&tap), 0).expect("run loop source");
        CFRunLoop::main().unwrap().add_source(Some(&source), unsafe { kCFRunLoopCommonModes });
        let _ = s.tap.set(tap);
    }
}

unsafe extern "C-unwind" fn on_event(
    _proxy: CGEventTapProxy,
    kind: CGEventType,
    event: NonNull<CGEvent>,
    app: *mut c_void,
) -> *mut CGEvent {
    let app = unsafe { &*(app as *const App) };
    // macOS switches a tap off if it ever responds too slowly.
    if kind == CGEventType::TapDisabledByTimeout || kind == CGEventType::TapDisabledByUserInput {
        if let Some(tap) = app.ivars().tap.get() {
            CGEvent::tap_enable(tap, true);
        }
        return event.as_ptr();
    }
    let e = Some(unsafe { event.as_ref() });
    let code = CGEvent::integer_value_field(e, CGEventField::KeyboardEventKeycode) as usize;
    match kind {
        CGEventType::KeyDown => {
            if CGEvent::integer_value_field(e, CGEventField::KeyboardEventAutorepeat) == 0 {
                app.key(code, true);
            }
        }
        CGEventType::KeyUp => app.key(code, false),
        CGEventType::FlagsChanged => {
            let mask = match code {
                54 | 55 => CGEventFlags::MaskCommand,
                56 | 60 => CGEventFlags::MaskShift,
                58 | 61 => CGEventFlags::MaskAlternate,
                59 | 62 => CGEventFlags::MaskControl,
                63 => CGEventFlags::MaskSecondaryFn,
                _ => CGEventFlags::empty(), // caps lock toggles, so always counts as a press
            };
            app.key(code, CGEvent::flags(e).contains(mask));
        }
        _ => {}
    }
    event.as_ptr()
}

fn open_audio() -> Result<(cpal::Stream, Sender<Hit>), Box<dyn std::error::Error>> {
    let device = cpal::default_host().default_output_device().ok_or("no audio output device")?;
    let supported = device.default_output_config()?;
    let mut config = supported.config();
    // Small buffer = low latency (256 frames is about 5 ms).
    if let cpal::SupportedBufferSize::Range { min, max } = supported.buffer_size() {
        config.buffer_size = cpal::BufferSize::Fixed(256.clamp(*min, *max));
    }
    let channels = config.channels as usize;
    let bank = sound::bank(config.sample_rate as f32);
    let (tx, rx) = channel::<Hit>();
    let mut voices: Vec<(usize, usize, f32)> = Vec::with_capacity(64); // sound, position, gain
    let stream = device.build_output_stream(
        config,
        move |out: &mut [f32], _: &_| {
            while voices.len() < 64 {
                let Ok((sound, gain)) = rx.try_recv() else { break };
                voices.push((sound, 0, gain));
            }
            for frame in out.chunks_mut(channels) {
                let mut mix = 0.0;
                for (sound, pos, gain) in &mut voices {
                    mix += bank[*sound].get(*pos).unwrap_or(&0.0) * *gain;
                    *pos += 1;
                }
                frame.fill(mix.tanh()); // soft limit when many keys overlap
            }
            voices.retain(|(sound, pos, _)| *pos < bank[*sound].len());
        },
        |e| eprintln!("audio: {e}"),
        None,
    )?;
    Ok((stream, tx))
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let mtm = MainThreadMarker::new().unwrap();
    let ns_app = NSApplication::sharedApplication(mtm);
    ns_app.setActivationPolicy(NSApplicationActivationPolicy::Accessory);
    ns_app.finishLaunching(); // a status item created before this may never appear

    let defaults = NSUserDefaults::standardUserDefaults();
    let volume = match defaults.objectForKey(ns_string!("volume")) {
        Some(_) => defaults.floatForKey(ns_string!("volume")).clamp(0.0, 1.0),
        None => 0.6,
    };
    let switch = match defaults.objectForKey(ns_string!("switch")) {
        Some(_) => defaults.integerForKey(ns_string!("switch")).clamp(0, sound::SWITCHES.len() as isize - 1),
        None => 1, // brown
    };
    let (stream, hits) = open_audio()?;
    let app = App::new(
        mtm,
        State {
            stream,
            hits,
            playing: Cell::new(false),
            last_key: Cell::new(Instant::now()),
            enabled: Cell::new(true),
            volume: Cell::new(volume),
            switch: Cell::new(switch as usize),
            tap: OnceCell::new(),
            status_item: OnceCell::new(),
        },
    );
    let target: &AnyObject = &app;

    let menu = NSMenu::new(mtm);
    let add = |title, action, key| unsafe {
        menu.addItemWithTitle_action_keyEquivalent(title, action, key)
    };
    let toggle = add(ns_string!("Key Sounds"), Some(sel!(toggle:)), ns_string!(""));
    unsafe { toggle.setTarget(Some(target)) };

    let switches = NSMenu::new(mtm);
    for (i, (name, _)) in sound::SWITCHES.iter().enumerate() {
        let item = unsafe {
            switches.addItemWithTitle_action_keyEquivalent(
                &NSString::from_str(name), Some(sel!(pickSwitch:)), ns_string!(""),
            )
        };
        item.setTag(i as isize);
        unsafe { item.setTarget(Some(target)) };
    }
    add(ns_string!("Switch"), None, ns_string!("")).setSubmenu(Some(&switches));

    let slider = unsafe {
        NSSlider::sliderWithValue_minValue_maxValue_target_action(
            volume as f64, 0.0, 1.0, Some(target), Some(sel!(volume:)), mtm,
        )
    };
    slider.setFrame(NSRect::new(NSPoint::new(20.0, 4.0), NSSize::new(160.0, 22.0)));
    slider.setAccessibilityLabel(Some(ns_string!("Volume")));
    let row = NSView::initWithFrame(
        NSView::alloc(mtm),
        NSRect::new(NSPoint::new(0.0, 0.0), NSSize::new(200.0, 30.0)),
    );
    row.addSubview(&slider);
    add(ns_string!("Volume"), None, ns_string!("")).setView(Some(&row));

    menu.addItem(&NSMenuItem::separatorItem(mtm));
    let login = add(ns_string!("Launch at Login"), Some(sel!(toggleLogin:)), ns_string!(""));
    unsafe { login.setTarget(Some(target)) };
    add(ns_string!("Quit Keypatter"), Some(sel!(terminate:)), ns_string!("q"));

    let item = NSStatusBar::systemStatusBar().statusItemWithLength(NSVariableStatusItemLength);
    if let Some(button) = item.button(mtm) {
        button.setImage(
            NSImage::imageWithSystemSymbolName_accessibilityDescription(
                ns_string!("keyboard"), Some(ns_string!("Keypatter")),
            ).as_deref(),
        );
    }
    item.setMenu(Some(&menu));
    let _ = app.ivars().status_item.set(item);

    CGRequestListenEventAccess(); // shows the Input Monitoring prompt the first time
    app.install_tap();
    unsafe {
        NSTimer::scheduledTimerWithTimeInterval_target_selector_userInfo_repeats(
            2.0, target, sel!(tick:), None, true,
        )
    };
    ns_app.run(); // never returns, so `app` outlives the event tap
    Ok(())
}
