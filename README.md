# OmniSuite - Ruby + TS Enterprise Hub

A lightweight Sinatra backend and TypeScript frontend application supporting tasks management, stock inventory tracking, and a Shared Drive photo explorer.

## Requirements

* **Ruby 3.x** with Bundler (e.g. Ruby 3.3.x with DevKit installed).
* **Python 3.x** (used to serve the frontend locally).

---

## How to Run the Application

### 1. Start the Backend
Execute the launcher script in the root directory:
```batch
run_backend.bat
```
This script will automatically detect your Ruby installation, install the required bundle dependencies, and start the Sinatra web API service on `http://localhost:4567`.

### 2. Start the Frontend
Serve the frontend directory over HTTP:
```bash
cd frontend/public
python -m http.server 8000
```
Then, open your web browser and navigate to **`http://localhost:8000`**.

---

## Shared Drive Configuration

You can configure the shared network directory (or any local directory) where files are stored and uploaded in the `backend/config.json` file.

1. Open `backend/config.json`:
   ```json
   {
     "shared_drive_path": "C:\\path\\to\\your\\shared\\drive"
   }
   ```
2. Replace `"C:\\path\\to\\your\\shared\\drive"` with your target shared folder path (e.g., `\\\\10.140.10.4\\ztcn\\公共文档MLWL\\接待照片 Resepsi`). Use double backslashes `\\` for path separators on Windows.
3. If left blank, the application will fallback to the environment variable `SHARED_DRIVE_PATH`, and ultimately default to a mock folder `backend/mock_shared_drive`.
