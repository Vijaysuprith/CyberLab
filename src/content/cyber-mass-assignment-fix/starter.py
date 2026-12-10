class Profile:
    """A student's account on the college fest ticketing site."""

    def __init__(self, user_id, name, email):
        self.user_id = user_id
        self.name = name
        self.email = email
        self.bio = ""
        self.city = ""
        self.phone = ""
        self.role = "student"
        self.is_admin = False
        self.wallet_balance = 0
        self.email_verified = False


EDITABLE = {"name", "bio", "city", "phone"}


def update_profile(profile, form):
    """Apply the fields a student submitted on the Edit profile page.

    form is the parsed request body, a dict of field name -> value.
    Return a sorted list of the field names that were ignored.
    """
    # TODO: this copies EVERY submitted field onto the profile, so a
    # crafted request with role=admin or wallet_balance=99999 works too.
    for key, value in form.items():
        setattr(profile, key, value)
    return []
