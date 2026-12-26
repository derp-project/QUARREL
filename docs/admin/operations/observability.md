# Watching Postal

- **Actions > Postal**: a failed run means at least one submission hit an unexpected error. The log names it on a line starting `[postal] #<issue> failed`. Rejected warriors are normal and don't fail the run.
- **Open issues labeled `warrior`**: anything open for more than an hour is stuck.
- **`ladder` branch history**: each submission adds a `submit:` commit and a `battle:` commit.

A full challenge plays 1,900 to 2,000 battles and takes several minutes. Runs stop starting new challenges after 15 minutes and hand over to another run.
