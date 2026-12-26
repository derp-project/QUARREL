# Watching Postal

- **Actions > Postal**: a failed run usually means a submission hit an unexpected error. The log names it on a line starting `[postal] #<issue> failed`. Rejected warriors are normal and don't fail the run.
- **Open issues labeled `warrior`**: anything open for more than an hour or two is stuck, unless there is a queue.
- **`ladder` branch history**: each accepted submission adds a `submit:` commit and a `battle:` commit.

A challenge to a full hill plays 1,900 to 2,000 battles; the time depends on how long the warriors survive. Runs stop starting new challenges after 15 minutes and hand over to another run.

## Sorting Issues
Submissions and ordinary issues share one tracker. Each form adds a label, so filter by it:

- [Open issues from people](https://github.com/derp-project/QUARREL/issues?q=is%3Aissue+is%3Aopen+-label%3Awarrior): everything except submissions. Bookmark this one.
- [Bugs](https://github.com/derp-project/QUARREL/issues?q=is%3Aissue+is%3Aopen+label%3Abug) and [ideas or questions](https://github.com/derp-project/QUARREL/issues?q=is%3Aissue+is%3Aopen+label%3Aidea).

GitHub can't mute notifications by label. If you watch the repository, add a mail filter for subjects containing `Warrior:`.

The labels `warrior`, `bug` and `idea` must exist in the repository, because a form silently skips a label that doesn't. No form except the warrior one may have a field called "Warrior source": the referee treats that heading as a submission.
