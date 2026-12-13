; Désinstallation de FortDex : retire la tâche planifiée de vérification des mises à jour
; (pas lors d'une mise à jour, sinon la vérification s'arrêterait jusqu'au prochain lancement).
!macro customUnInstall
  ${ifNot} ${isUpdated}
    nsExec::Exec 'schtasks.exe /Delete /F /TN "FortDex Update"'
  ${endIf}
!macroend
