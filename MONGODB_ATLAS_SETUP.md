# MongoDB Atlas Setup Guide for EmergencyQR

This guide provides step-by-step instructions for setting up MongoDB Atlas for the EmergencyQR project.

## Overview

MongoDB Atlas is a cloud-hosted MongoDB service that provides a free tier (M0) suitable for development and demo purposes. This guide will help you create a cluster, configure access, and get the connection string needed for the EmergencyQR backend.

## Prerequisites

- A MongoDB Atlas account (free to create)
- Internet connection
- Email address for account verification

## Step-by-Step Setup

### Step 1: Create MongoDB Atlas Account

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Click **"Try Free"** or **"Sign Up"**
3. Choose your sign-up method:
   - Sign up with Google
   - Sign up with email
4. Complete the registration process
5. Verify your email address if required

### Step 2: Create a New Cluster (M0 Free Tier)

1. After logging in, you'll see the **"Create a Cluster"** page
2. Select **"M0 Free"** tier (this is perfect for demos and development)
3. Choose your cloud provider and region:
   - **Provider**: AWS, Google Cloud, or Azure (any works fine)
   - **Region**: Choose the region closest to you or your users
   - For India-based demos, consider: `Mumbai (ap-south-1)` or `Singapore (ap-southeast-1)`
4. **Cluster Name**: Leave as default (`Cluster0`) or rename to `emergencyqr-cluster`
5. Click **"Create Cluster"**
6. Wait 3-5 minutes for the cluster to be created

### Step 3: Configure Network Access (Allow All IPs for Demo)

**Important**: For production, you should restrict IP addresses. For hackathon demos, we'll allow all IPs.

1. In the left sidebar, click **"Network Access"** (under Security)
2. Click **"Add IP Address"**
3. Choose one of these options:
   
   **Option A: Allow Access from Anywhere (Recommended for Demo)**
   - Click **"Allow Access from Anywhere"**
   - This automatically adds `0.0.0.0/0` (all IPs)
   - Click **"Confirm"**
   
   **Option B: Add Your Current IP**
   - Click **"Add Current IP Address"**
   - This adds only your current IP
   - Note: You'll need to update this if your IP changes
   
4. Wait for the status to change from "Pending" to "Active" (takes ~1 minute)

### Step 4: Create Database User

1. In the left sidebar, click **"Database Access"** (under Security)
2. Click **"Add New Database User"**
3. Choose **"Password"** authentication method
4. Fill in the user details:
   - **Username**: `emergencyqr-user` (or any name you prefer)
   - **Password**: Click **"Autogenerate Secure Password"** or create your own
   - **IMPORTANT**: Copy and save the password immediately! You'll need it for the connection string
5. Under **"Database User Privileges"**, select:
   - **Built-in Role**: `Read and write to any database`
6. Click **"Add User"**
7. Wait for the user to be created

### Step 5: Get Connection String

1. Go back to **"Database"** in the left sidebar (or click "Clusters" at the top)
2. Find your cluster and click **"Connect"**
3. Choose **"Connect your application"**
4. Select:
   - **Driver**: Node.js
   - **Version**: 4.1 or later
5. Copy the connection string. It will look like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. **Modify the connection string**:
   - Replace `<username>` with your database username (e.g., `emergencyqr-user`)
   - Replace `<password>` with the password you saved earlier
   - Add the database name after `.net/`: `/emergencyqr`
   
   **Final format**:
   ```
   mongodb+srv://emergencyqr-user:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/emergencyqr?retryWrites=true&w=majority
   ```

### Step 6: Add Connection String to Backend Environment

1. Navigate to your backend directory:
   ```bash
   cd backend
   ```

2. Open the `.env` file (create it from `.env.example` if it doesn't exist):
   ```bash
   copy .env.example .env
   ```

3. Add your MongoDB connection string:
   ```env
   MONGODB_URI=mongodb+srv://emergencyqr-user:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/emergencyqr?retryWrites=true&w=majority
   ```

4. Save the file

### Step 7: Test the Connection

1. Make sure you're in the backend directory
2. Start the backend server:
   ```bash
   npm start
   ```

3. Look for the success message:
   ```
   MongoDB Connected: cluster0.xxxxx.mongodb.net
   Server running on port 5000
   ```

4. If you see an error:
   - Check that the username and password are correct
   - Verify the network access is configured (0.0.0.0/0)
   - Ensure the database user has read/write permissions
   - Check that there are no typos in the connection string

## Connection String Format Explained

```
mongodb+srv://[username]:[password]@[cluster-url]/[database]?[options]
```

- **mongodb+srv://**: Protocol (SRV connection string)
- **username**: Database user you created
- **password**: User's password (URL-encoded if it contains special characters)
- **cluster-url**: Your cluster's URL (e.g., `cluster0.xxxxx.mongodb.net`)
- **database**: Database name (e.g., `emergencyqr`)
- **options**: Connection options (e.g., `retryWrites=true&w=majority`)

## Important Notes

### Password Special Characters

If your password contains special characters, you need to URL-encode them:
- `@` → `%40`
- `:` → `%3A`
- `/` → `%2F`
- `?` → `%3F`
- `#` → `%23`
- `[` → `%5B`
- `]` → `%5D`

Example: If password is `P@ssw0rd!`, use `P%40ssw0rd!` in the connection string.

### Database Name

The database name `emergencyqr` will be automatically created when you first insert data. You don't need to create it manually in Atlas.

### Collections

The following collections will be automatically created by Mongoose:
- `users`
- `medicalprofiles`
- `qrcodes`
- `emergencyalerts`

### Free Tier Limitations

The M0 Free tier includes:
- **Storage**: 512 MB
- **RAM**: Shared
- **Connections**: 500 concurrent connections
- **Backup**: Not included (manual exports only)

This is more than sufficient for a hackathon demo!

## Monitoring Your Database

### View Data in Atlas

1. Go to **"Database"** → **"Browse Collections"**
2. Select your database (`emergencyqr`)
3. View and edit documents in each collection
4. Use the search and filter features

### Monitor Performance

1. Go to **"Database"** → Click your cluster name
2. View the **"Metrics"** tab for:
   - Connections
   - Network traffic
   - Operations per second
   - Storage usage

## Troubleshooting

### Error: "Authentication failed"
- Double-check username and password in connection string
- Ensure password is URL-encoded if it contains special characters
- Verify the database user exists in "Database Access"

### Error: "Connection timeout"
- Check network access settings (should include 0.0.0.0/0 or your IP)
- Verify your internet connection
- Try a different network (some corporate networks block MongoDB ports)

### Error: "Server selection timeout"
- Cluster might still be initializing (wait a few minutes)
- Check network access configuration
- Verify the cluster URL in the connection string

### Can't see my data
- Make sure you're looking at the correct database name
- Check that your application successfully connected and inserted data
- Look in the correct collection (Mongoose pluralizes model names)

## Security Best Practices

### For Development/Demo
- ✅ Allow all IPs (0.0.0.0/0) for easy access
- ✅ Use a simple password for the demo
- ✅ Share credentials with team members as needed

### For Production (After Hackathon)
- ❌ Don't allow all IPs - restrict to your server's IP
- ✅ Use strong, randomly generated passwords
- ✅ Enable MongoDB Atlas backup
- ✅ Set up monitoring and alerts
- ✅ Use environment variables (never hardcode credentials)
- ✅ Rotate credentials regularly
- ✅ Enable audit logs

## Next Steps

After setting up MongoDB Atlas:

1. ✅ Connection string added to `backend/.env`
2. ✅ Backend server starts successfully
3. ✅ Test user registration to verify database writes
4. ✅ Check Atlas dashboard to see data appearing
5. ✅ Continue with deployment tasks (19.3, 19.4)

## Support Resources

- [MongoDB Atlas Documentation](https://docs.atlas.mongodb.com/)
- [MongoDB Connection String Format](https://docs.mongodb.com/manual/reference/connection-string/)
- [Mongoose Connection Guide](https://mongoosejs.com/docs/connections.html)
- [MongoDB Atlas Support](https://support.mongodb.com/)

## Summary Checklist

- [ ] MongoDB Atlas account created
- [ ] M0 Free cluster created
- [ ] Network access configured (0.0.0.0/0 for demo)
- [ ] Database user created with read/write permissions
- [ ] Password saved securely
- [ ] Connection string obtained
- [ ] Connection string added to `backend/.env`
- [ ] Backend server tested and connects successfully
- [ ] Data visible in Atlas dashboard after testing

---

**Estimated Time**: 10-15 minutes

**Cost**: Free (M0 tier)

**Difficulty**: Beginner-friendly
