# Demo application test inventory

These are application specifications for a fictional sandbox, not claims that Omnis has executed or passed them. Record actual results in TestBuddy. Discovery and generation must derive current page evidence independently.

| ID | Workflow | Steps | Expected result |
| --- | --- | --- | --- |
| LOGIN-01 | Valid login | Visit `/login`; fill configured email/password; submit | HTTP redirect to `/dashboard`; dashboard heading visible |
| LOGIN-02 | Invalid login | Submit a wrong password | Login remains visible; error “Email or password is incorrect.”; no authenticated cookie |
| AUTH-01 | Protected navigation | In a fresh browser, open `/employees` | Redirect to `/login` |
| PEOPLE-01 | Directory | Sign in; open `/employees` | Four employees; table headers ID, Name, Department, Role, Status; Avery Morgan and Casey Patel in Engineering |
| PEOPLE-02 | Filter | Select Engineering; apply filter | Two employee rows, Avery Morgan and Casey Patel; no Jordan Lee |
| PROJECT-01 | Project listing | Open `/projects` | Three projects; Customer portal, Reporting refresh, Accessibility review |
| TASK-01 | Create task | With separately authorized write scope, enter title, listed project and priority; submit | Redirect to `/tasks`; exact new title listed; task status Open; reference tasks preserved |
| TASK-02 | Empty title | Submit empty task title | Browser required-field validation or server rejection; no task created |
| TASK-03 | Session isolation | Create a task in browser A; sign in using a separate cookie jar in browser B | A's task absent in B |
| TASK-04 | Reset | Create a task; approve reset | Created tasks removed in that session; TSK-301 and TSK-302 remain |
| REPORT-01 | Application summary | Open `/reports` | Four employees, three projects, two reference tasks; session task count matches current session; explicit non-execution provenance |
| LOGOUT-01 | Logout | Submit Sign out; revisit `/dashboard` | Redirect to `/login`; cleared session cookie |

## Suggested baseline manual cases

To create an intentional, measurable coverage gap, the owner can save two manual cases covering LOGIN-01 and PROJECT-01 in the reviewed TestBuddy project. Do not claim those cases exist unless the native project actually contains them. PEOPLE-01 may then be an uncovered candidate, subject to current discovery and canonical coverage verification.

## Scope guidance

Initial discovery should read `/dashboard`, `/employees`, `/projects`, `/tasks`, `/reports` after the single reviewed login POST. It must not submit task creation/reset/logout forms without corresponding explicit authority. Filter query navigation is outside the initial flat-path production discovery scope. No unexpected cross-origin navigation is necessary for any workflow.
