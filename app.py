
from flask import Flask, render_template, jsonify, request
from database import get_db_connection

app = Flask(__name__)


# Home dashboard
@app.route("/")
def home():
    return render_template("index.html")


# Get all team members
@app.route("/get_users")
def get_users():

    connection = get_db_connection()

    if connection is None:
        return jsonify({"error": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    cursor.execute("SELECT * FROM users ORDER BY id DESC")
    users = cursor.fetchall()

    cursor.close()
    connection.close()

    return jsonify(users)


# Update availability
@app.route("/update_availability", methods=["POST"])
def update_availability():

    data = request.get_json()

    user_id = data.get("id")
    availability = data.get("is_available")

    if not isinstance(user_id, int) or not isinstance(availability, bool):
        return jsonify({"success": False, "message": "Invalid data"}), 400

    connection = get_db_connection()

    if connection is None:
        return jsonify({"success": False, "message": "Database connection failed"}), 500

    cursor = connection.cursor()

    try:
        cursor.execute(
            "UPDATE users SET is_available = %s WHERE id = %s",
            (availability, user_id)
        )

        if cursor.rowcount == 0:
            connection.rollback()
            return jsonify({"success": False, "message": "User not found"}), 404

        connection.commit()

        return jsonify({
            "success": True,
            "message": "Availability updated successfully"
        })

    except Exception as error:
        connection.rollback()
        return jsonify({"success": False, "message": str(error)}), 500

    finally:
        cursor.close()
        connection.close()


if __name__ == "__main__":
    app.run(debug=True)
