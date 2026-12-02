# Image MySQL avec les scripts SQL intégrés
# Ils sont exécutés une seule fois, au premier démarrage (base vide), dans l'ordre des numéros
FROM mysql:8.0
COPY library.sql /docker-entrypoint-initdb.d/1-library.sql
COPY emprunts.sql /docker-entrypoint-initdb.d/2-emprunts.sql
COPY email_unique.sql /docker-entrypoint-initdb.d/3-email_unique.sql
