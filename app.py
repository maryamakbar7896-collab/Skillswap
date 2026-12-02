import os
import sqlite3
from flask import Flask, jsonify, render_template, request
from werkzeug.security import check_password_hash, generate_password_hash

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "skillswap.db")

app = Flask(__name__)


def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS skills (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                skill_offered TEXT NOT NULL,
                skill_wanted TEXT NOT NULL,
                level TEXT NOT NULL DEFAULT 'Intermediate',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS swap_requests (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                skill_id INTEGER,
                skill_title TEXT,
                requester_name TEXT NOT NULL,
                requester_email TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS community_joins (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                interest TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS contact_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.commit()


def serialize_skill(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "skillOffered": row["skill_offered"],
        "skillWanted": row["skill_wanted"],
        "level": row["level"],
    }


@app.route("/")
def home():
    return render_template("index.html")


# --- AUTH ROUTES ---
@app.route("/api/signup", methods=["POST"])
def signup():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not name or not email or not password:
        return jsonify({"error": "Name, email, and password are required."}), 400

    with get_db_connection() as conn:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if existing:
            return jsonify({"error": "An account with this email already exists."}), 409

        password_hash = generate_password_hash(password)
        cursor = conn.execute(
            "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
            (name, email, password_hash),
        )
        conn.commit()
        user_id = cursor.lastrowid

    return jsonify(
        {
            "message": "Account created successfully!",
            "user": {"id": user_id, "name": name, "email": email},
        }
    ), 201


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    with get_db_connection() as conn:
        user = conn.execute(
            "SELECT id, name, email, password_hash FROM users WHERE email = ?",
            (email,),
        ).fetchone()

    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Invalid email or password."}), 401

    return jsonify(
        {
            "message": "Logged in successfully!",
            "user": {"id": user["id"], "name": user["name"], "email": user["email"]},
        }
    ), 200


# --- SKILLS CRUD ROUTES ---
@app.route("/api/skills", methods=["GET"])
def get_skills():
    with get_db_connection() as conn:
        rows = conn.execute(
            "SELECT id, name, email, skill_offered, skill_wanted, level FROM skills ORDER BY id DESC"
        ).fetchall()
    return jsonify([serialize_skill(row) for row in rows]), 200


@app.route("/api/skills", methods=["POST"])
def create_skill():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    skill_offered = (data.get("skillOffered") or data.get("teach") or "").strip()
    skill_wanted = (data.get("skillWanted") or data.get("learn") or "").strip()
    level = (data.get("level") or "Intermediate").strip()

    if not name or not email or not skill_offered or not skill_wanted:
        return jsonify({"error": "All skill fields are required."}), 400

    with get_db_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO skills (name, email, skill_offered, skill_wanted, level)
            VALUES (?, ?, ?, ?, ?)
            """,
            (name, email, skill_offered, skill_wanted, level),
        )
        conn.commit()
        skill_id = cursor.lastrowid
        row = conn.execute(
            "SELECT id, name, email, skill_offered, skill_wanted, level FROM skills WHERE id = ?",
            (skill_id,),
        ).fetchone()

    return jsonify(
        {
            "message": "Your skill has been shared!",
            "skill": serialize_skill(row),
        }
    ), 201


@app.route("/api/skills/<int:skill_id>", methods=["PUT"])
def update_skill(skill_id):
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    skill_offered = (data.get("skillOffered") or data.get("teach") or "").strip()
    skill_wanted = (data.get("skillWanted") or data.get("learn") or "").strip()
    level = (data.get("level") or "Intermediate").strip()

    if not name or not skill_offered or not skill_wanted:
        return jsonify({"error": "Name, skill offered, and skill wanted are required."}), 400

    with get_db_connection() as conn:
        existing = conn.execute("SELECT id, email FROM skills WHERE id = ?", (skill_id,)).fetchone()
        if not existing:
            return jsonify({"error": "Skill not found."}), 404

        final_email = email or existing["email"]
        conn.execute(
            """
            UPDATE skills
            SET name = ?, email = ?, skill_offered = ?, skill_wanted = ?, level = ?
            WHERE id = ?
            """,
            (name, final_email, skill_offered, skill_wanted, level, skill_id),
        )
        conn.commit()
        row = conn.execute(
            "SELECT id, name, email, skill_offered, skill_wanted, level FROM skills WHERE id = ?",
            (skill_id,),
        ).fetchone()

    return jsonify(
        {
            "message": "Skill updated successfully!",
            "skill": serialize_skill(row),
        }
    ), 200


@app.route("/api/skills/<int:skill_id>", methods=["DELETE"])
def delete_skill(skill_id):
    with get_db_connection() as conn:
        existing = conn.execute("SELECT id FROM skills WHERE id = ?", (skill_id,)).fetchone()
        if not existing:
            return jsonify({"error": "Skill not found."}), 404

        conn.execute("DELETE FROM skills WHERE id = ?", (skill_id,))
        conn.commit()

    return jsonify({"message": "Skill deleted successfully."}), 200


# --- SWAP REQUESTS ---
@app.route("/api/swap-requests", methods=["POST"])
def create_swap_request():
    data = request.get_json(silent=True) or {}
    skill_id = data.get("skill_id")
    skill_title = (data.get("skill_title") or "Skill").strip()
    requester_name = (data.get("requester_name") or "").strip()
    requester_email = (data.get("requester_email") or "").strip()

    if not requester_name or not requester_email:
        return jsonify({"error": "Please login first to send a swap request."}), 400

    with get_db_connection() as conn:
        conn.execute(
            """
            INSERT INTO swap_requests (skill_id, skill_title, requester_name, requester_email)
            VALUES (?, ?, ?, ?)
            """,
            (skill_id, skill_title, requester_name, requester_email),
        )
        conn.commit()

    return jsonify({"message": f'Swap request sent for "{skill_title}"!'}), 201


# --- JOIN & CONTACT ---
@app.route("/api/join", methods=["POST"])
def join_community():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    interest = (data.get("interest") or "").strip()

    if not name or not email or not interest:
        return jsonify({"error": "Name, email, and interest are required."}), 400

    with get_db_connection() as conn:
        conn.execute(
            "INSERT INTO community_joins (name, email, interest) VALUES (?, ?, ?)",
            (name, email, interest),
        )
        conn.commit()

    return jsonify({"message": f"Welcome to SkillSwap, {name}!"}), 201


@app.route("/api/contact", methods=["POST"])
def contact():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    message = (data.get("message") or "").strip()

    if not name or not email or not message:
        return jsonify({"error": "Name, email, and message are required."}), 400

    with get_db_connection() as conn:
        conn.execute(
            "INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)",
            (name, email, message),
        )
        conn.commit()

    return jsonify({"message": "Thank you! Your message has been sent."}), 201


init_db()

if __name__ == "__main__":
    app.run(debug=True)