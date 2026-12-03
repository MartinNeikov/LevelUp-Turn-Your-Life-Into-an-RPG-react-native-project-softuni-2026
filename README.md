# LevelUp — Turn Your Life Into an RPG

LevelUp is a React Native mobile application that turns everyday activities into RPG quests. Complete daily and personal quests, earn XP, level up your character, and collect attribute points.

## Android APK

[Download LevelUp for Android](https://expo.dev/accounts/martinneikovs-team/projects/level-up-softuni-project-2026/builds/d06cbf2d-a6d7-4857-83c0-4077eee1a87f)


Demo Account : demo@abv.bg 
password : 123456

Open the link on your Android device and select Install to download the APK.
## Technologies

- React Native and Expo
- React Navigation — Stack and Bottom Tabs
- Supabase — Authentication, PostgreSQL, and Storage
- AsyncStorage — persistent authentication session
- Expo Sensors — pedometer
- Expo Location — GPS tracking

## Installation and Setup

### Requirements

- Node.js and npm
- An Android phone or emulator
- Access to the configured Supabase backend
- An Expo development build for testing native tracking

### 1. Clone the repository

```bash
git clone https://github.com/MartinNeikov/LevelUp-Turn-Your-Life-Into-an-RPG-react-native-project-softuni-2026.git
```

Open the downloaded project folder:

```bash
cd LevelUp-Turn-Your-Life-Into-an-RPG-react-native-project-softuni-2026
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create `.env.local` in the project root using `.env.example` as a reference:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Use the URL and publishable key for the configured project. Never use a Supabase service role key in the mobile application.

The application requires the project's database tables, functions, policies, and avatar storage bucket. Environment variables alone do not configure a new Supabase project.

### 4. Start the application

```bash
npx expo start
```

For an installed development build:

```bash
npx expo start --dev-client
```

After changing environment variables, restart Metro:

```bash
npx expo start --clear
```

Native tracking must be tested on a physical device using the development build. Expo Go does not provide the complete native testing environment for this project.

## Functional Guide

### Application Overview

**Name:** LevelUp  
**Category:** Productivity and personal development

The application helps users build habits through quests and character progression. Users select focus attributes, complete activities, and receive XP and attribute points.

### User Access

| User | Available functionality |
| --- | --- |
| Guest | Welcome, registration, and login |
| Signed-in user without selected focus attributes | Choose Path |
| Signed-in user with selected focus attributes | Home, Quests, Profile, and quest management |

Navigation depends on the Supabase session. Internal screens are registered only for authenticated users.

### Authentication

Users can register with a display name, email, password, and password confirmation.

Login uses Supabase email and password authentication. The session persists locally, so restarting the application does not require signing in again while the session remains valid.

Logout clears the local session and returns the user to the authentication screens.

### Navigation

The application combines a Stack Navigator with a Bottom Tab Navigator.

The main tabs are:

- **Home** — character, level, XP, and focus attributes.
- **Quests** — daily, personal, and finished quests.
- **Profile** — account information and attribute points.

Quest details and the quest creation/editing form are opened through the stack.

Selecting a quest passes its ID to the details screen. Daily quests also pass their assigned date.

### Home and Character Progression

Home displays:

- Total accumulated XP.
- Current character level.
- An XP progress bar.
- XP earned toward the next level.
- Selected focus attributes.
- A character image loaded from Supabase Storage.

Each level requires **100 XP**.

For example, a player with 235 total XP is level 3 and has 35/100 XP toward level 4.

There are six character images. Higher levels continue using the sixth image.

### Daily Quests

Daily quests are assigned by the backend for the current day using the Europe/Sofia calendar date.

The selection contains two quests matching the player's focus attributes and one from another attribute.

Daily quests can award different amounts of XP. Completing a quest also awards one point to its attribute.

Completed daily quests appear in Finished Quests. The application displays daily completion history for the latest seven calendar days.

### Personal Quests

Users can create personal quests with:

- Title.
- Description.
- Attribute.
- Tracking type and target when applicable.

Personal quests award **10 XP** and **one attribute point** when completed.

A personal quest can be edited or deleted before it starts. Once started, editing and deletion are unavailable.

Completed personal quests leave Personal Quests and appear in Finished Quests for 24 hours.

### Quest Tracking

| Type | Completion requirement |
| --- | --- |
| Manual | The user confirms completion |
| Steps | The saved step count reaches the target |
| Distance | The saved GPS distance reaches the target |
| Duration | The saved walking time reaches the target |

Tracked quest types are available for **Endurance**.

Personal quests must be started before completion. Tracked quests must reach their saved target before completion becomes available.

### Native Features

**Pedometer**

Step quests use the device's step sensor. The application checks availability and requests the necessary motion permission.

**GPS**

Distance and walking-duration quests use device location. The application requests foreground location permission and checks whether location services are enabled.

GPS measurements are filtered to reduce inaccurate readings. Distance and walking time remain estimates.

Tracking runs while the application is active in the foreground. Background tracking is not supported.

### Profile

Profile displays:

- Display name.
- Email.
- Character image.
- Level and total XP.
- Points for each attribute.
- Logout button.

The six attributes are Strength, Intelligence, Discipline, Endurance, Charisma, and Creativity.

Profile information is read-only.

### Backend and Data Operations

Application data comes from Supabase.

| Operation | Usage |
| --- | --- |
| Read | Quests, completion status, XP, and attribute points |
| Create | Personal quests |
| Update | Personal quest drafts and quest progress |
| Delete | Personal quest drafts |

Quest start, progress, and completion operations use database functions.

Row Level Security restricts access to user-owned records. System quest templates can be read through their configured policies.

The quest list supports pull-to-refresh.

### Forms and Validation

Registration validates:

- Required display name, email, password, and confirmation.
- A minimum password length of six characters.
- Matching password confirmation.

Choose Path requires two or three selected attributes.

Personal quest forms validate required fields and tracked targets. Targets must be positive whole numbers within the supported range.

The application uses non-text controls:

- Switches for focus attributes.
- Pickers for quest attributes and tracking types.

Forms use keyboard-aware layouts and safe areas.

### XP, Attribute Points, and Cleanup

Rewards are stored separately from quest history.

Completion operations prevent repeated reward allocation for an already completed quest.

Scheduled database cleanup:

- Removes daily quest records outside the seven-day retention window.
- Checks every 15 minutes for personal quests completed at least 24 hours ago.

Cleanup removes quest history rather than the accumulated player progress.

### Loading and Error Handling

The application provides loading states and error messages when requests fail.

Users can refresh quest lists and retry loading profile data.

If internet access is unavailable, requests show an error. Loading data again after restoring the connection retrieves the current backend state.

The application does not support completing and synchronizing quests fully offline.

### Typical User Flow

1. Register or log in.
2. Select two or three focus attributes.
3. View the character and XP on Home.
4. Open Quests and select a daily quest or create a personal quest.
5. Start the quest when required.
6. Grant sensor or location permission for tracked quests.
7. Reach the target and complete the quest.
8. View the reward on Home and Profile.
9. Find the completed quest in Finished Quests.

