# The installer window, for dmgbuild. Run through `./build.sh dmg`.
files = ["target/dmg/Keypatter.app"]
symlinks = {"Applications": "/Applications"}
icon = "AppIcon.icns"
background = "dmg/background.tiff"  # background.html at 1x and 2x
format = "UDZO"
window_rect = ((240, 180), (680, 468))  # 440 plus the title bar
default_view = "icon-view"
show_icon_preview = False
show_status_bar = show_tab_view = show_toolbar = show_pathbar = show_sidebar = False
icon_size = 128
text_size = 14
icon_locations = {"Keypatter.app": (170, 222), "Applications": (510, 222)}
