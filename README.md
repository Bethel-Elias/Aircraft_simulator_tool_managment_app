# Ethiopian Airlines – Simulator Workshop Tool Management System

## Project Overview

The **Simulator Workshop Tool Management System** is a full-stack web application developed to manage, monitor, and control tools and equipment used in Ethiopian Airlines' Aircraft Simulator Workshop.

The system provides a centralized platform for managing tool inventory, simulator information, maintenance activities, calibration records, tool transactions, work orders, and user access.

The main objective is to improve workshop efficiency, ensure proper tool accountability, simplify maintenance tracking, and provide reliable information about workshop resources.

## Objectives

- Digitize simulator workshop tool management.
- Maintain accurate and centralized tool inventory records.
- Track tool issuance, returns, transfers, and missing tools.
- Monitor calibration schedules and expiration dates.
- Manage simulator maintenance activities.
- Improve accountability through user roles and permissions.
- Generate notifications for important workshop activities.
- Improve visibility of simulator and workshop operations.

## Technology Stack

### Frontend
- React.js
- Vite
- React Router DOM
- Axios
- CSS Modules
- Lucide React
- Recharts

### Backend
- Node.js
- Express.js
- REST API
- JWT Authentication
- Bcrypt.js
- Multer
- Express Validator

### Database
- MySQL
- MySQL2

### Development Tools
- Visual Studio Code
- Git and GitHub
- Postman
- npm

## Main Features

### 1. Dashboard
- Overview of total tools.
- Available tools.
- Issued tools.
- Overdue tools.
- Tools under maintenance.
- Missing tools.
- Tool status statistics.
- Recent transactions.
- Simulator fleet overview.

### 2. Tool Inventory Management
- Register new workshop tools.
- Update existing tool information.
- Delete tools based on permissions.
- Assign categories and simulators.
- Track tool locations.
- Monitor tool conditions and availability.
- Generate and manage QR code information.

### 3. Category Management
- Organize tools by category.
- Maintain structured tool classification.
- Select categories when adding or editing tools.

### 4. Simulator Management
- Register aircraft simulators.
- Manage simulator information.
- Track simulator operational status.
- View simulator details.
- Monitor simulator maintenance history.

### 5. Tool Transactions
- Issue tools to technicians.
- Record tool returns.
- Transfer tools.
- Report missing tools.
- Report damaged tools.
- Maintain transaction history and accountability.

### 6. Calibration Management
- Record calibration certificates.
- Track calibration due dates.
- Monitor overdue calibration.
- Record calibration results.
- Identify tools requiring calibration.

### 7. Maintenance Management
- Report tool maintenance issues.
- Track maintenance progress.
- Record inspection and repair activities.
- Document maintenance resolution.
- Update tool status after maintenance completion.

### 8. Work Order Management
- Create simulator maintenance work orders.
- Assign technicians.
- Define maintenance priorities.
- Track work order progress.
- Record task descriptions.
- Monitor completed and pending work orders.

### 9. User Management
- Create and manage user accounts.
- Assign user roles.
- Activate and deactivate accounts.
- Control access based on permissions.

### 10. Notifications
- Notify users about important workshop activities.
- Calibration reminders.
- Tool return notifications.
- Maintenance notifications.
- System notifications.
- Read and unread notification tracking.

### 11. User Settings
- View user profile information.
- Edit profile information according to permissions.
- Change account passwords.

## User Roles and Access Control

The application implements role-based access control (RBAC).

| Role | Description |
|---|---|
| ADMIN | Full system administration |
| MANAGER | Workshop management |
| SUPERVISOR | Workshop supervision |
| TOOL_CONTROLLER | Tool inventory and transaction management |
| TECHNICIAN | Maintenance and assigned work orders |
| CALIBRATION_OFFICER | Calibration management |
| QUALITY | Quality-related monitoring |
| VIEWER | Read-only access |

Access to individual operations is controlled by backend authorization middleware.

## Tool Statuses

- AVAILABLE
- ISSUED
- MAINTENANCE
- CALIBRATION
- MISSING
- SCRAPPED

## Simulator Statuses

- OPERATIONAL
- MAINTENANCE
- AOG (Aircraft on Ground)

## Maintenance Statuses

- REPORTED
- UNDER_INSPECTION
- UNDER_REPAIR
- AWAITING_PARTS
- COMPLETED
- SCRAPPED

## Work Order Statuses

- OPEN
- IN_PROGRESS
- ON_HOLD
- COMPLETED
- CANCELLED

**Developed for:** Ethiopian Airlines

**Project:** Simulator Workshop Tool Management System

**Application Type:** Full-Stack Web Application

**Frontend:** React.js

**Backend:** Node.js & Express.js

**Database:** MySQL
