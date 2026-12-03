#!/bin/sh
# Press "Save" on Lens Studio's save-recording dialog through System Events.
# Usage: press-save.sh        brings Lens Studio forward and presses Save
#        press-save.sh check  only reports what it can see, changes nothing
mode=${1:-press}
osascript - "$mode" <<'EOF'
on run argv
  set mode to item 1 of argv
  with timeout of 40 seconds
    tell application "System Events"
      set procs to every process whose bundle identifier is "com.snap.LensStudio"
      if procs is {} then return "Lens Studio is not running"
      set p to item 1 of procs
      if mode is "press" then
        set frontmost of p to true
        delay 1.5
      end if
      tell p
        set seen to ""
        repeat with w in windows
          set seen to seen & " [" & (name of w) & "]"
          set targets to {contents of w} & (sheets of w)
          repeat with t in targets
            if exists (button "Save" of t) then
              if mode is "press" then
                click button "Save" of t
                return "pressed Save in: " & (name of w)
              end if
              return "Save button found in: " & (name of w)
            end if
          end repeat
          if (name of w) contains "Save" then
            if mode is "press" then
              key code 36
              return "sent Return to: " & (name of w)
            end if
            return "save window found: " & (name of w)
          end if
        end repeat
        return "no Save button found; windows:" & seen
      end tell
    end tell
  end timeout
end run
EOF
