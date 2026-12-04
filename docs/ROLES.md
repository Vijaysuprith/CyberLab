# Roles, dashboards and community

SkillDeck has four roles. Every account starts as **Student**. Higher roles are granted, never self-selected,
and every grant is recorded in the audit log. Permissions are enforced in the database with row-level security,
so a modified browser cannot do anything its role does not allow.

| Role | Who | How they get it |
| --- | --- | --- |
| Student | Anyone learning | Signs up (email or GitHub) |
| Developer | Writes and maintains challenges | Applies from their dashboard; an admin approves |
| Admin | Runs the community and publishing | Created by a super admin |
| Super admin | Owns the platform (Vijay) | Set once in the database at setup; only super admins can create more |

## What each role can do

| Action | Student | Developer | Admin | Super admin |
| --- | --- | --- | --- | --- |
| Solve challenges, keep progress and streaks | Yes | Yes | Yes | Yes |
| Rate and review a challenge they attempted | Yes | Yes | Yes | Yes |
| Chat in challenge channels, track rooms and DMs | Yes | Yes | Yes | Yes |
| Post problem proposals, comment, upvote | Yes | Yes | Yes | Yes |
| Report a message, comment or review | Yes | Yes | Yes | Yes |
| Adopt a proposal into a draft challenge | No | Yes | Yes | Yes |
| Create and edit draft challenges | No | Own drafts | All | All |
| See stats for a challenge (solve rate, failed tests) | No | Own challenges | All | All |
| Publish a challenge | No | No | Yes | Yes |
| Hide content, warn or mute users | No | No | Yes | Yes |
| Change a user between Student and Developer | No | No | Yes | Yes |
| Create, remove or change admins | No | No | No | Yes |
| Read the full audit log, change platform settings | No | No | Own actions | Yes |

No one can change their own role. Removing the last super admin is blocked.

## Dashboards

**Student:** progress, streak and points; recommended next challenge; today's daily challenge; my proposals and
their status; unread messages; reviews I have written.

**Developer:** proposal queue sorted by upvotes, with "adopt into draft"; my challenges by status (draft, in review,
published); per-challenge stats (attempts, solve rate, most-failed test, average rating, latest reviews);
discussion threads on my challenges that need an answer.

**Admin:** moderation queue (reported messages, comments, reviews) with hide, warn and mute; drafts waiting
for approval, each showing its validation result (solution passes, starter fails); user search with role
changes between Student and Developer; developer applications; daily active users and submissions per day.

**Super admin:** everything an admin sees, plus admin management, the full audit log, platform settings
(daily challenge, sign-ups on or off, chat on or off) and system health.

## Live chat rules

- Channels: one per challenge, one study room per track, and direct messages between users.
- Spoiler guard: in a challenge channel, code blocks are hidden from users who have not solved that challenge,
  with a "solve it to reveal" note. Hints in words are fine.
- Every message has a report button. Reports go to the admin moderation queue.
- Rate limit of 10 messages a minute per user; a basic word filter; muted users can read but not post.
- DMs can be turned off per user; anyone can block another user.

## Problem proposals

1. A user posts an idea: title, scenario, side (attack, defence, forensics), track and an example.
2. Others discuss it in comments and upvote it.
3. A developer marks it **under review**, then **adopts** it into a draft challenge (linked from the proposal),
   or **declines** it with a reason.
4. When the challenge is published, the proposer is credited on the challenge page and notified.

## Database tables

`profiles` (id, display name, college, role, muted_until) · `submissions` · `progress` · `reviews`
(user, challenge, rating, difficulty vote, text) · `proposals` (author, title, body, side, track, status,
adopted_challenge) · `proposal_votes` · `comments` (on proposals or challenges) · `channels` (kind: challenge,
track or dm) · `channel_members` · `messages` · `reports` (target, reason, status) · `audit_log` (actor,
action, target, before, after, time) · `challenges` (moved from src/content once the developer dashboard exists).
