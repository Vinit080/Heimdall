from flask import Blueprint

bp = Blueprint('api', __name__)

from app.api import health
from app.api import auth
from app.api import dashboard
from app.api import cases
from app.api import threats
from app.api import intel
from app.api import honeypot
from app.api import apikeys
from app.api import canary
from app.api import internal
from app.api import admin
from app.api import integrations
from app.api import edr
from app.api import attack_graph
from app.api import ai
from app.api import support
