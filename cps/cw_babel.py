from babel import negotiate_locale
from flask_babel import Babel, Locale
from babel.core import UnknownLocaleError
from flask import request
from .cw_login import current_user

from . import logger

log = logger.create()

babel = Babel()

# Cookie holding the language chosen by visitors without an account (language switcher)
LOCALE_COOKIE = "cw_locale"
# Languages listed first in the language switcher
PREFERRED_LOCALES = ("zh_Hans_CN", "zh_Hant_TW", "en", "ja")
LOCALE_LABELS = {
    "zh_Hans_CN": "简体中文",
    "zh_Hant_TW": "繁體中文",
    "en": "English",
    "ja": "日本語",
}


def get_locale():
    # if a user is logged in, use the locale from the user settings
    if current_user is not None and hasattr(current_user, "locale"):
        # if the account is the guest account bypass the config lang settings
        if current_user.name != 'Guest':
            return current_user.locale

    # visitors without an account: language chosen with the language switcher
    chosen = request.cookies.get(LOCALE_COOKIE)
    if chosen and chosen in get_available_translations():
        return chosen

    preferred = list()
    if request.accept_languages:
        for x in request.accept_languages.values():
            try:
                preferred.append(str(Locale.parse(x.replace('-', '_'))))
            except (UnknownLocaleError, ValueError) as e:
                log.debug('Could not parse locale "%s": %s', x, e)

    return negotiate_locale(preferred or ['en'], get_available_translations())


def get_user_locale_language(user_language):
    return Locale.parse(user_language).get_language_name(get_locale())


def get_available_locale():
    return sorted(babel.list_translations(), key=lambda x: x.display_name.lower())


def get_available_translations():
    return set(str(item) for item in get_available_locale())


def get_ui_locales():
    """Languages for the language switcher: the preferred ones first, each named in its own language"""
    available = dict((str(item), item) for item in get_available_locale())
    current = str(get_locale())
    result = list()
    for code in PREFERRED_LOCALES:
        if code in available:
            result.append({"code": code, "label": LOCALE_LABELS[code], "preferred": True})
    for code, item in sorted(available.items(), key=lambda x: (x[1].display_name or x[0]).lower()):
        if code not in PREFERRED_LOCALES:
            name = item.display_name or code
            result.append({"code": code, "label": name[:1].upper() + name[1:], "preferred": False})
    for entry in result:
        entry["active"] = entry["code"] == current
    return result
