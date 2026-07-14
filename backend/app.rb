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

# Database File Paths (Offline Mock Fallback)
LOCAL_DB_FILE = File.expand_path('local_db.json', __dir__)

# Firestore Connection Setup
def firestore_client
  @firestore ||= begin
    # Check if a Firestore key file path is provided in ENV
    key_path = ENV['GOOGLE_APPLICATION_CREDENTIALS']
    project_id = ENV['FIRESTORE_PROJECT_ID']
    
    if key_path && File.exist?(key_path) && project_id
      Google::Cloud::Firestore.new(
        project_id: project_id,
        credentials: key_path
      )
    else
      nil
    end
  rescue => e
    puts "Failed to initialize Firestore: #{e.message}"
    nil
  end
end

# Helper to read data (Firestore OR Local Fallback)
def read_data(collection_name)
  client = firestore_client
  if client
    begin
      docs = client.col(collection_name).get
      docs.map { |d| d.data.merge(id: d.document_id) }
    rescue => e
      puts "Firestore read error: #{e.message}, falling back to local storage"
      read_local_db(collection_name)
    end
  else
    read_local_db(collection_name)
  end
end

# Helper to write data (Firestore OR Local Fallback)
def write_data(collection_name, doc_id, data)
  client = firestore_client
  if client
    begin
      client.col(collection_name).doc(doc_id).set(data, merge: true)
      true
    rescue => e
      puts "Firestore write error: #{e.message}, writing to local storage"
      write_local_db(collection_name, doc_id, data)
    end
  else
    write_local_db(collection_name, doc_id, data)
  end
end

# Helper to delete data (Firestore OR Local Fallback)
def delete_data(collection_name, doc_id)
  client = firestore_client
  if client
    begin
      client.col(collection_name).doc(doc_id).delete
      true
    rescue => e
      puts "Firestore delete error: #{e.message}, deleting locally"
      delete_local_db(collection_name, doc_id)
    end
  else
    delete_local_db(collection_name, doc_id)
  end
end

# Local JSON DB helpers
def read_local_db(collection_name)
  unless File.exist?(LOCAL_DB_FILE)
    seed_local_db
  end
  db = JSON.parse(File.read(LOCAL_DB_FILE))
  db[collection_name] || []
end

def write_local_db(collection_name, doc_id, data)
  db = File.exist?(LOCAL_DB_FILE) ? JSON.parse(File.read(LOCAL_DB_FILE)) : {}
  db[collection_name] ||= []
  
  # Remove existing if any, and append updated data
  db[collection_name].reject! { |item| item['id'] == doc_id }
  db[collection_name] << data.merge('id' => doc_id)
  
  File.write(LOCAL_DB_FILE, JSON.pretty_generate(db))
  true
end

def delete_local_db(collection_name, doc_id)
  return true unless File.exist?(LOCAL_DB_FILE)
  db = JSON.parse(File.read(LOCAL_DB_FILE))
  db[collection_name] ||= []
  db[collection_name].reject! { |item| item['id'] == doc_id }
  
  File.write(LOCAL_DB_FILE, JSON.pretty_generate(db))
  true
end

def seed_local_db
  default_db = {
    'tasks' => [
      { 'id' => 'TSK-1001', 'title' => 'Persiapkan Laporan Inventaris Bulanan', 'project' => 'Internal Audit', 'assignedTo' => 'User 1', 'startDate' => '2026-07-14', 'deadline' => '2026-07-21', 'level' => 'biasa', 'createdAt' => '2026-07-14 09:00:00', 'status' => 'Sedang Berjalan', 'blockers' => '' },
      { 'id' => 'TSK-1002', 'title' => 'Update Stok Backdrop Banner CNGR', 'project' => 'Signage Setup', 'assignedTo' => 'User 2', 'startDate' => '2026-07-14', 'deadline' => '2026-07-16', 'level' => 'penting', 'createdAt' => '2026-07-14 09:30:00', 'status' => 'Belum Selesai', 'blockers' => 'Menunggu kiriman vendor' },
      { 'id' => 'TSK-1003', 'title' => 'Audit ID Card Holder & Lanyard PIC', 'project' => 'HR Support', 'assignedTo' => 'User 3', 'startDate' => '2026-07-12', 'deadline' => '2026-07-13', 'level' => 'biasa', 'createdAt' => '2026-07-12 11:00:00', 'status' => 'Selesai', 'blockers' => '' }
    ],
    'inventory' => [
      { 'id' => 'INV-001', 'name' => 'Backdrop Banner PVC', 'spec' => '3m x 2m PVC', 'qty' => 4, 'category' => 'Signage', 'status' => 'Perlu Ganti' },
      { 'id' => 'INV-002', 'name' => 'Roll-Up Banner Media', 'spec' => '85cm x 200cm', 'qty' => 6, 'category' => 'Signage', 'status' => 'Baik' },
      { 'id' => 'INV-003', 'name' => 'Stiker Helm Safety CNGR', 'spec' => '10cm x 10cm', 'qty' => 120, 'category' => 'Stiker', 'status' => 'Baik' }
    ],
    'loans' => [
      { 'id' => 'LN-001', 'itemId' => 'INV-001', 'itemName' => 'Backdrop Banner PVC', 'borrower' => 'User 1', 'qty' => 1, 'loanDate' => '2026-07-14', 'returnDate' => '2026-07-16', 'status' => 'Borrowed', 'purpose' => 'CNGR Anniversary event' }
    ]
  }
  File.write(LOCAL_DB_FILE, JSON.pretty_generate(default_db))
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

