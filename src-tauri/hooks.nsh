; the pictures of the game (files.rs) go with it. an update leaves them where they are: the new version uses most of them again
!macro NSIS_HOOK_PREUNINSTALL
  ${If} $UpdateMode <> 1
    RMDir /r "$INSTDIR\files"
  ${EndIf}
!macroend
