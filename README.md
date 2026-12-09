MERN Task Manager

A full-stack Task Management application built using the MERN stack (MongoDB, Express.js, React.js, and Node.js). It allows users to manage their tasks, securely authenticate their accounts, upload task attachments, and track task progress. It also includes an admin portal for managing users and overseeing task activities.

 Features:

> Authentication & Authorization

User registration and login.

Email verification using Nodemailer.

Forgot password and password reset functionality.

JWT-based authentication.

Protected routes for authenticated users.

Role-based access control (User and Admin).

> Task Management

Create, view, update, and delete tasks.

Manage and track task information.

Assign tasks through the admin portal.

Task approval functionality.

> File Attachments

Upload attachments with tasks.

Support for PDF, JPG, JPEG, PNG, DOC, and DOCX files.

Download task attachments.

File validation and upload size restrictions using Multer.

> Admin Portal

View and manage users.

Update user roles.

View and manage tasks.

Assign tasks to users.

Approve tasks.

View task analytics.

> State Management

Redux Toolkit for global state management.

Separate authentication and task slices.

Async operations using createAsyncThunk.

Centralized API handling using Axios.
