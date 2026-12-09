import hmac
import os
import secrets

from flask import Flask, abort, redirect, render_template, request, session, url_for
import psycopg
from psycopg.rows import dict_row


def create_app():
    app = Flask(__name__)
    app.config.update(
        SECRET_KEY=os.environ["TICKETS_SECRET_KEY"],
        MAX_CONTENT_LENGTH=16_384,
        SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_SECURE=os.environ.get("TICKETS_SECURE_COOKIE") == "1",
    )
    settings = {
        "host": os.environ["TICKETS_DB_HOST"],
        "port": os.environ.get("TICKETS_DB_PORT", "5432"),
        "dbname": "ti3062_03",
        "user": "app03",
        "password": os.environ["TICKETS_DB_PASSWORD"],
        "sslmode": os.environ.get("TICKETS_DB_SSLMODE", "prefer"),
        "connect_timeout": 4,
        "application_name": "mesa_ayuda_03",
        "row_factory": dict_row,
    }

    @app.get("/")
    def index():
        return show_board()

    @app.post("/tickets")
    def add_ticket():
        token = session.get("csrf_token", "")
        received = request.form.get("csrf_token", "")
        if not token or not hmac.compare_digest(token.encode(), received.encode()):
            abort(400)

        form = {key: request.form.get(key, "").strip() for key in ("subject", "description", "category")}
        if not 1 <= len(form["subject"]) <= 100 or not 1 <= len(form["description"]) <= 600:
            return show_board(form, "Completa el asunto y la descripción dentro de los límites indicados.", 422)
        if not form["category"].isascii() or not form["category"].isdecimal() or len(form["category"]) > 9:
            return show_board(form, "Selecciona una categoría de la lista.", 422)

        with psycopg.connect(**settings) as connection:
            result = connection.execute(
                """
                INSERT INTO mesa.tickets (subject, description, category_id)
                SELECT %s, %s, id FROM mesa.categories WHERE id = %s
                RETURNING id
                """,
                (form["subject"], form["description"], int(form["category"])),
            ).fetchone()
        if result is None:
            return show_board(form, "Selecciona una categoría de la lista.", 422)
        session["ticket_created"] = result["id"]
        return redirect(url_for("index"), code=303)

    def show_board(form=None, error="", code=200):
        with psycopg.connect(**settings) as connection:
            categories = connection.execute("SELECT id, name FROM mesa.categories ORDER BY name").fetchall()
            tickets = connection.execute(
                """
                SELECT t.id, t.subject, t.description, c.name AS category,
                       t.created_at AT TIME ZONE 'America/Santiago' AS created_local
                FROM mesa.tickets t
                JOIN mesa.categories c ON c.id = t.category_id
                ORDER BY t.id DESC LIMIT 50
                """
            ).fetchall()
        if "csrf_token" not in session:
            session["csrf_token"] = secrets.token_urlsafe(32)
        return render_template(
            "board.html", categories=categories, tickets=tickets, form=form or {},
            error=error, csrf_token=session["csrf_token"], created=session.pop("ticket_created", None),
        ), code

    @app.errorhandler(psycopg.OperationalError)
    def unavailable(error):
        app.logger.warning("PostgreSQL no disponible (%s)", type(error).__name__)
        return render_template("unavailable.html"), 503

    @app.after_request
    def set_headers(response):
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
        )
        response.headers["X-Content-Type-Options"] = "nosniff"
        if request.endpoint != "static":
            response.headers["Cache-Control"] = "no-store"
        return response

    return app
