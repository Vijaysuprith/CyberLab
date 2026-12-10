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
    """Copy only allow-listed fields; report everything else as ignored."""
    ignored = []
    for key, value in form.items():
        if key in EDITABLE:
            setattr(profile, key, value)
        else:
            ignored.append(key)
    return sorted(ignored)
