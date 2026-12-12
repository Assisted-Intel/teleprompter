"""Local teleprompter. Script text and settings stay in the browser."""

from flask import Flask, render_template

app = Flask(__name__)


@app.route("/")
def editor():
    return render_template("editor.html")


@app.route("/prompter")
def prompter():
    return render_template("prompter.html")


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5555, debug=True)
