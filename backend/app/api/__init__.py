from flask import Blueprint

bp = Blueprint('api', __name__)

from app.api import health
from app.api import auth
from app.api import dashboard
from app.api import cases
from app.api import threats
from app.api import intel
from app.api import ai
from app.api import honeypot
