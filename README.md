# 🏙️ SmartCity Sentinel
## AI-Based Civic Issue Reporting System

> A full-stack MERN application with AI-powered civic issue classification, duplicate detection, priority routing, and real-time status tracking.

---

##  Table of Contents
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [ML Model](#ml-model)
- [Demo Credentials](#demo-credentials)

---

## ✨ Features

| Feature | Description |
|---|---|
|  Auth | JWT login/register, bcrypt hashing, role-based access (user/admin) |
|  Complaint Submission | Image upload (multer), description, GPS location, unique complaint ID |
|  AI Classification | Keyword+image-based classification → issue type, confidence, priority |
|  Duplicate Detection | Perceptual image hashing + location proximity check |
|  Department Routing | Auto-assigns department based on issue type |
|  Status Tracking | Submitted → In Progress → Resolved/Rejected with full timeline |
|  Notifications | In-app notifications on submit & status changes |
|  Analytics | Charts, trends, priority/status/department distribution, area heatmap |
|  Admin Dashboard | Filter, update, assign, delete any complaint |

---

## Tech Stack

- **Frontend**: React 
- **Backend**: Node.js, Express.js
- **Database**: MongoDB + Mongoose
- **ML**: TensorFlow.js (Node), MobileNetV2 architecture
- **Auth**: JWT + bcryptjs
- **Upload**: Multer + Sharp (image hashing)

---

## Project Structure

```
smartcity-sentinel/
├── client/                  # React frontend
│   └── src/
│       ├── components/      # Sidebar, StatCard, ComplaintCard, StatusTimeline
│       ├── pages/           # All 8 pages
│       ├── context/         # AuthContext (JWT state)
│       ├── hooks/           # api.js (all axios calls)
│       └── index.css        # Global design system
│
├── server/                  # Node.js + Express backend
│   ├── config/              # db.js (MongoDB connection)
│   ├── controllers/         # auth, complaint, analytics, predict, notification
│   ├── middleware/          # auth.js (JWT), upload.js (multer)
│   ├── models/              # User, Complaint, Notification (Mongoose schemas)
│   ├── routes/              # auth, complaints, admin, analytics, predict, notifications
│   ├── utils/               # classifier.js (AI logic, hashing, proximity)
│   └── index.js             # Entry point
│
└── model/                   # ML model training
    ├── train.js             # TensorFlow.js training script
    └── dataset/             # Place Kaggle dataset here (see ML section)
```

---

##  Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Git

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd smartcity-sentinel
```

### 2. Install all dependencies
```bash
npm run install:all
```
This installs dependencies for root, server, client, and model.

### 3. Configure environment variables

**Server** — copy and edit:
```bash
cd server
cp .env.example .env
```

Edit `server/.env`:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/smartcity_sentinel
JWT_SECRET=your_super_secret_jwt_key_change_this
NODE_ENV=development
ADMIN_CODE=ADMIN2024
```

**Client** — create `client/.env`:
```
REACT_APP_API_URL=http://localhost:5000
```

### 4. Start MongoDB
```bash
# macOS (Homebrew)
brew services start mongodb-community

# Ubuntu/Debian
sudo systemctl start mongod

# Windows
net start MongoDB

# Or use MongoDB Atlas (free tier) — paste the connection string in .env
```

### 5. Run the application
```bash
# From the root directory — runs both server and client
npm run dev
```

Or run separately:
```bash
# Terminal 1 — Backend (port 5000)
cd server && npm run dev

# Terminal 2 — Frontend (port 3000)
cd client && npm start
```

### 6. Open in browser
```
http://localhost:3000
```

---

##  Environment Variables

### Server (`server/.env`)

| Variable | Description | Default |
|---|---|---|
| `PORT` | Server port | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/smartcity_sentinel` |
| `JWT_SECRET` | Secret key for JWT signing | *(required)* |
| `NODE_ENV` | Environment | `development` |
| `ADMIN_CODE` | Secret code for admin registration | `ADMIN2024` |
| `CLIENT_URL` | Frontend URL for CORS | `http://localhost:3000` |

---

##  API Reference

### Auth
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Register new user |
| POST | `/api/auth/login` | No | Login |
| GET | `/api/auth/me` | Yes | Get current user |
| PUT | `/api/auth/profile` | Yes | Update profile |

### Complaints
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/complaints` | User | Submit complaint (multipart/form-data) |
| GET | `/api/complaints/my` | User | Get my complaints |
| GET | `/api/complaints/:id` | User | Get single complaint |
| GET | `/api/complaints` | Admin | Get all complaints |
| PUT | `/api/complaints/:id/status` | Admin | Update status/department |
| DELETE | `/api/complaints/:id` | Admin | Delete complaint |

### AI Prediction
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/predict` | User | Predict issue type from image+description |

### Notifications
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/notifications` | User | Get notifications |
| PUT | `/api/notifications/read-all` | User | Mark all read |
| PUT | `/api/notifications/:id/read` | User | Mark one read |
| DELETE | `/api/notifications/:id` | User | Delete notification |

### Analytics
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/analytics` | Admin | Full analytics data |
| GET | `/api/analytics/my` | User | Personal stats |

### Admin
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/admin/dashboard` | Admin | Dashboard summary |
| GET | `/api/admin/users` | Admin | All users |

---

##  ML Model (TensorFlow.js)

### Dataset Setup
1. Download from Kaggle: https://www.kaggle.com/datasets/akinduhiman/urban-issues-dataset/data
2. Extract to `model/dataset/`
3. Structure should be:
```
model/dataset/
├── pothole/     (images)
├── garbage/     (images)
├── electric/    (images)
├── tree/        (images)
└── ...
```

### Training
```bash
cd model
npm install
npm run train
```
Model saved to `model/trained/`. Server loads it automatically on next restart.

### How Classification Works (Current)
The system uses **multi-modal classification**:

1. **Primary**: Keyword-based text analysis of the description
2. **Secondary**: Image perceptual hash for duplicate detection
3. **Future**: TF.js model predictions (plug in after training)

To plug in the trained model, update `server/controllers/predictController.js`:
```js
const tf = require('@tensorflow/tfjs-node');
const model = await tf.loadLayersModel('file://./model/trained/model.json');
const tensor = tf.node.decodeImage(imageBuffer)
  .resizeBilinear([224, 224])
  .expandDims(0)
  .div(255.0);
const predictions = model.predict(tensor);
```

### Priority Logic
| Issue Type | Priority |
|---|---|
| pothole, electric, road | 🔴 High |
| garbage, water | 🟡 Medium |
| tree, building, other | 🟢 Low |

### Department Mapping
| Issue Type | Department |
|---|---|
| pothole / road | Road Department |
| garbage | Sanitation Department |
| electric | Electricity Department |
| tree | Forest & Municipal Department |
| water | Water Supply Department |
| building | Building & Infrastructure Department |
| other | General Municipal Department |

### Duplicate Detection Algorithm
```
For each new complaint:
  1. Generate perceptual hash (8×8 grayscale → binary → hex)
  2. Find complaints within 150m radius of same issue type
  3. Compare image hash (Hamming distance < 15 bits = similar)
  4. If location + image match → return existing complaint
  5. Otherwise → create new complaint
```

---

##  Demo Credentials

### Register as Admin
On the register page, use admin code: `ADMIN2024`

### Register as User
Leave the admin code blank.

### Admin Features
- View **all complaints** (not just yours)
- **Filter** by status, priority, issue type, search
- **Update status** of any complaint
- **Assign department** and officer
- **Delete** invalid complaints
- View **analytics** with charts and heatmap

---


