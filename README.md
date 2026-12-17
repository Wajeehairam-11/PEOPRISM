# PEOPRISM – Employee Management System

PEOPRISM is a web-based employee management application built with React, Node.js, Express, and MongoDB. It helps organizations manage employees, departments, attendance, leave requests, performance, and workforce reports through a centralized and user-friendly dashboard.

## Features

- **Dashboard:** View employee statistics, attendance summaries, and workforce insights.
- **Employee Management:** Add, view, update, search, and manage employee records.
- **Department Management:** Create and organize departments and maintain organizational information.
- **Attendance Management:** Track employee attendance, check-in, check-out, and attendance records.
- **Leave Management:** Manage employee leave requests and access leave information.
- **Performance Management:** View and manage employee performance information.
- **Reports & Analytics:** Explore workforce reports, statistics, and visual insights.
- **Role-Based Access:** Separate application experiences for Admins, Managers, and Employees.
- **Guest Mode:** Explore Management Preview and Employee Preview using sample data.
- **Profile Management:** Access personal profile and employee information.
- **Help & Support:** Access application guidance and support information.

## Live Application

- **Frontend:** https://peoprism.vercel.app/
- **Backend API:** https://peoprism-backend.onrender.com
- **GitHub Repository:** https://github.com/Wajeehairam-11/PEOPRISM

## Technologies Used

- React.js
- Vite
- JavaScript
- HTML5
- CSS3
- Lucide React
- Node.js
- Express.js
- MongoDB
- Mongoose
- REST API
- Git & GitHub
- Postman
- MongoDB Atlas
- Vercel
- Render

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Wajeehairam-11/PEOPRISM.git
```

### 2. Open the Project Folder

```bash
cd PEOPRISM
```

### 3. Install Backend Dependencies

```bash
cd backend
npm install
```

### 4. Configure Backend Environment Variables

Create a `.env` file inside the backend folder and configure the required environment variables.

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Add any other environment variables required by the backend configuration.

### 5. Start the Backend Server

```bash
npm run dev
```

### 6. Install Frontend Dependencies

Open another terminal:

```bash
cd frontend
npm install
```

### 7. Configure Frontend Environment Variables

Create a `.env` file inside the frontend folder.

```env
VITE_API_URL=http://localhost:5000/api
```

### 8. Start the Frontend

```bash
npm run dev
```

Open the local URL displayed in your terminal to use PEOPRISM.

## Database

PEOPRISM uses MongoDB for storing application data, including employee information, user accounts, departments, attendance, leave records, and other workforce-related information.

Mongoose is used for database connectivity and data management.

## Project Purpose

This project was developed as part of an Employee Management System internship task at Syntecxhub to demonstrate practical knowledge of React.js, Node.js, Express.js, MongoDB, REST API development, authentication, and full-stack web application development.

## Author

**Shaik Wajeeha Iram**

B.Tech Computer Science and Engineering | 2025

GitHub: [Wajeehairam-11](https://github.com/Wajeehairam-11)

---

**PEOPRISM – People First. Progress Always.**
