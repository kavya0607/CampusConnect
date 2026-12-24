# CampusConnect

### Student Resource Sharing Platform

A centralized platform designed to simplify the way students discover, share, and manage academic resources. CampusConnect brings study materials and collaborative learning resources together in one accessible space.

---

## Overview

CampusConnect is a full-stack web application developed to make academic resource sharing easier and more organized. It allows students to contribute learning materials, explore resources shared by others, and manage their own academic collections.

## Key Features

- **User Authentication** – Secure user registration and login.
- **Resource Upload** – Upload and share academic PDF materials.
- **Resource Discovery** – Search and filter resources by subject.
- **Ratings & Reviews** – Share feedback and rate learning resources.
- **Bookmarks** – Save useful resources for quick access.
- **Personal Dashboard** – Manage uploaded resources and bookmarks.
- **Resource Management** – Delete resources uploaded by the authenticated user.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| File Storage | Cloudinary |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| File Handling | Multer |

## Project Structure

```text
CampusConnect/
├── models/
│   ├── resource.js
│   └── user.js
├── index.html
├── style.css
├── script.js
├── server.js
├── package.json
├── package-lock.json
├── favicon.svg
└── .gitignore
```

## Getting Started

**1. Clone the repository**

```bash
git clone https://github.com/kavya0607/CampusConnect.git
```

**2. Navigate to the project directory**

```bash
cd CampusConnect
```

**3. Install dependencies**

```bash
npm install
```

**4. Configure environment variables**

Create a `.env` file in the root directory and add the required MongoDB, Cloudinary and authentication configuration.

**5. Start the backend server**

```bash
node server.js
```

**6. Launch the frontend**

Open `index.html` using the VS Code Live Server extension.

## Future Enhancements

- Advanced resource categorization and filtering.
- Improved user experience and accessibility.
- Enhanced resource discovery and management.
- Additional collaborative learning features.

## Author

**Kavya**

B.Tech | Data Science & Artificial Intelligence

[GitHub Profile](https://github.com/kavya0607)

---

*Built to make learning resources more accessible and collaborative.*
