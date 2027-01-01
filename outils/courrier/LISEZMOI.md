# Courrier de Tee Line

Petit programme (Python seul) qui lit, envoie et surveille la boîte contact@teeline.eu depuis le Raspberry Pi.

- `teemail.py` : le programme, en commandes (`tee-mail aide`) et en serveur MCP pour Claude Code.
- `installer.sh` : le pose dans `~/tee-mail`, sans sudo, avec une surveillance toutes les cinq minutes.

Le mot de passe se tape une fois sur le Raspberry (`tee-mail motdepasse`). Il n'est ni ici, ni dans la liste des destinataires.
