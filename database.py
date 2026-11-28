
import mysql.connector

def get_db_connection():
    try:
        connection = mysql.connector.connect(
            host="localhost",
            user="root",
            password="Shrav@2699",
            database="team_tracker"
        )
        return connection

    except mysql.connector.Error as error:
        print("Database connection error:", error)
        return None
