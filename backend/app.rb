require 'sinatra'
require 'sinatra/json'
require 'rack/cors'
require 'json'
require 'google/cloud/firestore'
require 'fileutils'

MOCK_SHARED_DRIVE_PATH = File.expand_path('mock_shared_drive', __dir__)

def active_shared_drive_path
  configured_path = nil
  config_path = File.expand_path('config.json', __dir__)
  if File.exist?(config_path)
    begin
      config = JSON.parse(File.read(config_path))
      configured_path = config['shared_drive_path']
    rescue => e
      puts "Error reading config.json: #{e.message}"
    end
  end
  configured_path = ENV['SHARED_DRIVE_PATH'] if configured_path.nil? || configured_path.strip.empty?

  if configured_path && !configured_path.strip.empty? && Dir.exist?(configured_path)
    configured_path
  else
    FileUtils.mkdir_p(MOCK_SHARED_DRIVE_PATH) unless Dir.exist?(MOCK_SHARED_DRIVE_PATH)
    MOCK_SHARED_DRIVE_PATH
  end
end

# Configure Sinatra Server
set :port, 4567
set :public_folder, File.expand_path('../frontend/public', __dir__)

# Enable CORS for local network and dev servers
use Rack::Cors do
  allow do
    origins '*'
    resource '*', headers: :any, methods: [:get, :post, :put, :delete, :options]
  end
end

# Database SQLite Setup
require 'sqlite3'
DB_FILE = File.expand_path('omnisuite.db', __dir__)

def db_connection
  @db ||= begin
    db = SQLite3::Database.new(DB_FILE)
    db.results_as_hash = true
    
    # Create tables if they don't exist
    db.execute <<-SQL
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT,
        project TEXT,
        assignedTo TEXT,
        startDate TEXT,
        deadline TEXT,
        level TEXT,
        createdAt TEXT,
        status TEXT,
        blockers TEXT
      );
    SQL
    
    db.execute <<-SQL
      CREATE TABLE IF NOT EXISTS inventory (
        id TEXT PRIMARY KEY,
        name TEXT,
        spec TEXT,
        qty INTEGER,
        category TEXT,
        status TEXT
      );
    SQL
    
    db.execute <<-SQL
      CREATE TABLE IF NOT EXISTS loans (
        id TEXT PRIMARY KEY,
        itemId TEXT,
        itemName TEXT,
        borrower TEXT,
        qty INTEGER,
        loanDate TEXT,
        returnDate TEXT,
        status TEXT,
        purpose TEXT
      );
    SQL
    
    # Seed if tasks table is empty
    if db.get_first_value("SELECT COUNT(*) FROM tasks") == 0
      db.execute("INSERT INTO tasks VALUES ('TSK-1001', 'Persiapkan Laporan Inventaris Bulanan', 'Internal Audit', 'User 1', '2026-07-14', '2026-07-21', 'biasa', '2026-07-14 09:00:00', 'Sedang Berjalan', '')")
      db.execute("INSERT INTO tasks VALUES ('TSK-1002', 'Update Stok Backdrop Banner CNGR', 'Signage Setup', 'User 2', '2026-07-14', '2026-07-16', 'penting', '2026-07-14 09:30:00', 'Belum Selesai', 'Menunggu kiriman vendor')")
      db.execute("INSERT INTO tasks VALUES ('TSK-1003', 'Audit ID Card Holder & Lanyard PIC', 'HR Support', 'User 3', '2026-07-12', '2026-07-13', 'biasa', '2026-07-12 11:00:00', 'Selesai', '')")
    end
    
    if db.get_first_value("SELECT COUNT(*) FROM inventory") == 0
      db.execute("INSERT INTO inventory VALUES ('INV-001', 'Backdrop Banner PVC', '3m x 2m PVC', 4, 'Signage', 'Perlu Ganti')")
      db.execute("INSERT INTO inventory VALUES ('INV-002', 'Roll-Up Banner Media', '85cm x 200cm', 6, 'Signage', 'Baik')")
      db.execute("INSERT INTO inventory VALUES ('INV-003', 'Stiker Helm Safety CNGR', '10cm x 10cm', 120, 'Stiker', 'Baik')")
    end
    
    if db.get_first_value("SELECT COUNT(*) FROM loans") == 0
      db.execute("INSERT INTO loans VALUES ('LN-001', 'INV-001', 'Backdrop Banner PVC', 'User 1', 1, '2026-07-14', '2026-07-16', 'Borrowed', 'CNGR Anniversary event')")
    end
    
    db
  end
end

def read_data(collection_name)
  db_connection.execute("SELECT * FROM #{collection_name}").map do |row|
    row.transform_keys(&:to_s)
  end
end

def write_data(collection_name, doc_id, data)
  keys = data.keys.reject { |k| k == 'id' }
  values = keys.map { |k| data[k] }
  
  exists = db_connection.get_first_value("SELECT COUNT(*) FROM #{collection_name} WHERE id = ?", [doc_id]) > 0
  if exists
    set_clause = keys.map { |k| "#{k} = ?" }.join(', ')
    db_connection.execute("UPDATE #{collection_name} SET #{set_clause} WHERE id = ?", values + [doc_id])
  else
    all_keys = ['id'] + keys
    placeholders = all_keys.map { '?' }.join(', ')
    db_connection.execute("INSERT INTO #{collection_name} (#{all_keys.join(', ')}) VALUES (#{placeholders})", [doc_id] + values)
  end
  true
end

def delete_data(collection_name, doc_id)
  db_connection.execute("DELETE FROM #{collection_name} WHERE id = ?", [doc_id])
  true
end

# --- Sinatra Routes ---

# Serve Frontend Index
get '/' do
  send_file File.join(settings.public_folder, 'index.html')
end

# Database Status Info
get '/api/db/status' do
  status = {
    connected: !firestore_client.nil?,
    mode: firestore_client.nil? ? 'offline' : 'firestore',
    provider: 'Ruby Sinatra Server'
  }
  json status
end

# Task API Endpoints
get '/api/tasks' do
  json read_data('tasks')
end

post '/api/tasks' do
  task_data = JSON.parse(request.body.read)
  task_id = task_data['id'] || "TSK-#{rand(1000..9999)}"
  task_data['id'] = task_id
  write_data('tasks', task_id, task_data)
  json task_data
end

put '/api/tasks/:id' do |id|
  task_data = JSON.parse(request.body.read)
  write_data('tasks', id, task_data)
  json task_data
end

delete '/api/tasks/:id' do |id|
  delete_data('tasks', id)
  json({ success: true, message: "Task #{id} deleted successfully." })
end

# Inventory API Endpoints
get '/api/inventory' do
  json read_data('inventory')
end

post '/api/inventory' do
  inv_data = JSON.parse(request.body.read)
  inv_id = inv_data['id'] || "INV-#{rand(100..999)}"
  inv_data['id'] = inv_id
  write_data('inventory', inv_id, inv_data)
  json inv_data
end

put '/api/inventory/:id' do |id|
  inv_data = JSON.parse(request.body.read)
  write_data('inventory', id, inv_data)
  json inv_data
end

delete '/api/inventory/:id' do |id|
  delete_data('inventory', id)
  json({ success: true, message: "Inventory item #{id} deleted successfully." })
end

# Loan API Endpoints
get '/api/loans' do
  json read_data('loans')
end

post '/api/loans' do
  loan_data = JSON.parse(request.body.read)
  loan_id = loan_data['id'] || "LN-#{rand(100..999)}"
  loan_data['id'] = loan_id
  write_data('loans', loan_id, loan_data)
  json loan_data
end

put '/api/loans/:id' do |id|
  loan_data = JSON.parse(request.body.read)
  write_data('loans', id, loan_data)
  json loan_data
end

# Shared Drive API Routes
get '/api/shared-drive/files' do
  path = active_shared_drive_path
  files = []
  begin
    if Dir.exist?(path)
      Dir.children(path).each do |filename|
        filepath = File.join(path, filename)
        next if File.directory?(filepath)
        next unless filename =~ /\.(png|jpg|jpeg|gif|webp)$/i
        
        stat = File.stat(filepath)
        files << {
          name: filename,
          size: stat.size,
          mtime: stat.mtime.strftime('%Y-%m-%d %H:%M:%S'),
          url: "/api/shared-drive/view/#{ERB::Util.url_encode(filename)}"
        }
      end
    end
    json({ success: true, path: path, files: files })
  rescue => e
    status 500
    json({ success: false, error: e.message, path: path })
  end
end

get '/api/shared-drive/view/:filename' do |filename|
  decoded_filename = ERB::Util.url_decode(filename)
  path = File.join(active_shared_drive_path, decoded_filename)
  if File.exist?(path)
    send_file path
  else
    status 404
    "File not found"
  end
end

post '/api/shared-drive/upload' do
  if params[:file] && params[:file][:tempfile]
    tempfile = params[:file][:tempfile]
    filename = params[:file][:filename]
    target_path = File.join(active_shared_drive_path, filename)
    
    begin
      FileUtils.cp(tempfile.path, target_path)
      json({ success: true, message: "File uploaded successfully to shared drive.", file: filename })
    rescue => e
      status 500
      json({ success: false, error: e.message })
    end
  else
    status 400
    json({ success: false, error: "No file uploaded" })
  end
end

get '/api/db/download' do
  send_file DB_FILE, filename: 'omnisuite.db', type: 'application/x-sqlite3'
end

