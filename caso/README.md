# Aplicación del caso · Mesa de ayuda TI

El formulario registra un asunto, una descripción y una categoría. La vista consulta los 50 tickets más recientes en PostgreSQL y muestra la categoría relacionada. Está pensada para datos ficticios.

## Probar con PostgreSQL local

Desde esta carpeta, con PostgreSQL instalado y con acceso al rol administrador local, crea la base y sus tablas. Los comandos usan PowerShell 7.

```powershell
psql -h 127.0.0.1 -U postgres -d postgres -f bootstrap.sql
psql -h 127.0.0.1 -U postgres -d postgres -c "\password app03"
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

El segundo comando pide la contraseña de `app03` de forma interactiva. Configura el host, la contraseña y el secreto en la terminal que ejecutará el servicio.

```powershell
$env:TICKETS_DB_HOST = '127.0.0.1'
$env:TICKETS_DB_PASSWORD = Read-Host 'Contraseña de app03' -MaskInput
$env:TICKETS_SECRET_KEY = .\.venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(48))"
.\.venv\Scripts\waitress-serve.exe --listen=127.0.0.1:8000 --call app:create_app
```

Abre [la mesa de ayuda local](http://127.0.0.1:8000/), registra una solicitud ficticia y recarga la página para comprobar el listado.

## Instalar en AWS

Primero sigue el orden de la [guía del laboratorio](../guia-aws.md). El servicio espera PostgreSQL en la dirección privada de `bd-03`.

### bd-03

1. Instala PostgreSQL. Copia únicamente `bootstrap.sql` a la instancia y ejecuta `sudo -u postgres psql -d postgres -f /ruta/bootstrap.sql`. El archivo debe ser legible para el usuario del sistema `postgres`.
2. Ejecuta `sudo -u postgres psql -c '\password app03'` y configura una contraseña exclusiva. La aplicación debe usar esa misma contraseña.
3. En `postgresql.conf` añade la IPv4 privada de `bd-03` a `listen_addresses`, conservando `localhost`. En `pg_hba.conf` agrega estas reglas antes de cualquier regla remota más general. Sustituye `IP_PRIVADA_WEB` por la dirección de `web-03`.

```text
host    ti3062_03    app03    IP_PRIVADA_WEB/32    scram-sha-256
host    all         app03    0.0.0.0/0           reject
```

4. Reinicia PostgreSQL y verifica su estado. En UFW permite 5432 desde la IPv4 privada de `web-03`. El Security Group aplica la restricción adicional por grupo. [Documentación de pg_hba.conf](https://www.postgresql.org/docs/current/auth-pg-hba-conf.html)

### web-03

1. Sube la carpeta `caso` al directorio personal de `ubuntu` e instala `python3-venv` y `nginx` con APT. Coloca los archivos en `/opt/mesa03` con permisos que permitan a la cuenta dinámica de systemd leer la aplicación, las plantillas y los estilos.

```bash
cd "$HOME/caso"
sudo install -d -m 755 /opt/mesa03 /opt/mesa03/templates /opt/mesa03/static /opt/mesa03/deploy
sudo install -m 644 app.py requirements.txt /opt/mesa03/
sudo install -m 644 templates/board.html templates/unavailable.html /opt/mesa03/templates/
sudo install -m 644 static/board.css /opt/mesa03/static/
sudo install -m 644 deploy/mesa03.service deploy/nginx-mesa03.conf deploy/mesa03.env.example /opt/mesa03/deploy/
sudo python3 -m venv /opt/mesa03/.venv
sudo /opt/mesa03/.venv/bin/python -m pip install -r /opt/mesa03/requirements.txt
sudo install -m 600 /opt/mesa03/deploy/mesa03.env.example /etc/mesa03.env
sudoedit /etc/mesa03.env
```

2. Completa `TICKETS_DB_HOST` con la IPv4 privada de `bd-03`, `TICKETS_DB_PASSWORD` con la contraseña de `app03` y `TICKETS_SECRET_KEY` con un valor generado mediante `python3 -c 'import secrets; print(secrets.token_urlsafe(48))'`. Una vez habilitado HTTPS, configura `TICKETS_SECURE_COOKIE=1` y reinicia el servicio.
3. Instala el servicio y la configuración de Nginx. El sitio de ejemplo escucha por HTTP en 80. Si la configuración de Nginx tiene otro servidor predeterminado en el puerto 80, deshabilita ese sitio de ejemplo antes de habilitar este.

```bash
sudo install -m 644 /opt/mesa03/deploy/mesa03.service /etc/systemd/system/mesa03.service
sudo systemctl daemon-reload
sudo systemctl enable --now mesa03
sudo install -m 644 /opt/mesa03/deploy/nginx-mesa03.conf /etc/nginx/sites-available/mesa03
sudo ln -s /etc/nginx/sites-available/mesa03 /etc/nginx/sites-enabled/mesa03
sudo nginx -t && sudo systemctl reload nginx
```

4. Comprueba desde tu navegador que el formulario inserta y lista un ticket ficticio usando la IPv4 pública de `web-03`. Registra P1 y verifica la conexión y los permisos de `app03` desde `web-03` para P3. El procedimiento local y el de AWS se evidencian por separado.
