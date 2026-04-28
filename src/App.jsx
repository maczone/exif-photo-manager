import { useState, useEffect, useRef } from 'react'
import Map from './components/Map'
import PhotoModal from './components/PhotoModal'

const API_BASE = '/api'

function App() {
  const [view, setView] = useState('gallery')
  const [photos, setPhotos] = useState([])
  const [stats, setStats] = useState({ totalPhotos: 0, byYear: [], byCategory: [] })
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [selectedPhoto, setSelectedPhoto] = useState(null)
  const [filters, setFilters] = useState({ category: '', year: '', search: '' })
  const fileInputRef = useRef(null)

  // 加载照片
  const loadPhotos = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams(filters)
      const res = await fetch(`${API_BASE}/photos?${params}`)
      const data = await res.json()
      setPhotos(data)
    } catch (error) {
      console.error('加载失败:', error)
    }
    setLoading(false)
  }

  // 加载统计
  const loadStats = async () => {
    try {
      const res = await fetch(`${API_BASE}/stats`)
      const data = await res.json()
      setStats(data)
    } catch (error) {
      console.error('统计加载失败:', error)
    }
  }

  useEffect(() => {
    if (view === 'gallery' || view === 'timeline') {
      loadPhotos()
    }
    if (view === 'map') {
      loadGeoPhotos()
    }
    loadStats()
  }, [view, filters])

  const [geoPhotos, setGeoPhotos] = useState([])

  const loadGeoPhotos = async () => {
    try {
      const res = await fetch(`${API_BASE}/photos/geo`)
      const data = await res.json()
      setGeoPhotos(data)
    } catch (error) {
      console.error('地图照片加载失败:', error)
    }
  }

  // 上传照片
  const handleUpload = async (e) => {
    const files = e.target.files
    if (!files.length) return

    setUploading(true)
    const formData = new FormData()
    for (let file of files) {
      formData.append('photos', file)
    }

    try {
      const res = await fetch(`${API_BASE}/photos`, {
        method: 'POST',
        body: formData
      })
      const data = await res.json()
      if (data.success) {
        loadPhotos()
        loadStats()
      }
    } catch (error) {
      console.error('上传失败:', error)
      alert('上传失败: ' + error.message)
    }
    setUploading(false)
  }

  // 删除照片
  const handleDelete = async (id) => {
    if (!confirm('确定要删除这张照片吗？')) return
    try {
      await fetch(`${API_BASE}/photos/${id}`, { method: 'DELETE' })
      loadPhotos()
      loadStats()
      setSelectedPhoto(null)
    } catch (error) {
      console.error('删除失败:', error)
    }
  }

  // 更新分类
  const handleUpdateCategory = async (id, category) => {
    try {
      await fetch(`${API_BASE}/photos/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category })
      })
      loadPhotos()
      loadStats()
    } catch (error) {
      console.error('更新失败:', error)
    }
  }

  // 拖放上传
  const handleDrop = (e) => {
    e.preventDefault()
    const files = e.dataTransfer.files
    if (files.length) {
      const fakeEvent = { target: { files } }
      handleUpload(fakeEvent)
    }
  }

  const years = [...new Set(stats.byYear.map(y => y.year))].sort((a, b) => b - a)

  return (
    <div className="app">
      <header className="header">
        <h1>📷 摄影作品EXIF智能解析与地理时空管理系统</h1>
        <nav className="nav">
          <button className={view === 'gallery' ? 'active' : ''} onClick={() => setView('gallery')}>图库</button>
          <button className={view === 'map' ? 'active' : ''} onClick={() => setView('map')}>地图</button>
          <button className={view === 'timeline' ? 'active' : ''} onClick={() => setView('timeline')}>时间线</button>
        </nav>
      </header>

      <main className="main-content">
        {/* 统计卡片 */}
        <div className="stats">
          <div className="stat-card">
            <h3>照片总数</h3>
            <div className="value">{stats.totalPhotos}</div>
          </div>
          {stats.byYear.slice(0, 3).map(y => (
            <div className="stat-card" key={y.year}>
              <h3>{y.year}年</h3>
              <div className="value">{y.count}</div>
            </div>
          ))}
        </div>

        {/* 图库视图 */}
        {view === 'gallery' && (
          <>
            {/* 上传区域 */}
            <div 
              className={`upload-zone ${uploading ? 'dragover' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
            >
              <input 
                ref={fileInputRef}
                type="file" 
                accept="image/*" 
                multiple 
                onChange={handleUpload}
              />
              <h3>{uploading ? '⏳ 正在上传和解析...' : '📤 点击或拖放照片上传'}</h3>
              <p>支持 JPG/PNG/TIFF/WEBP，最多20张同时上传，自动解析EXIF信息</p>
            </div>

            {/* 筛选器 */}
            <div className="filters">
              <input 
                type="text" 
                placeholder="🔍 搜索照片..." 
                value={filters.search}
                onChange={(e) => setFilters({...filters, search: e.target.value})}
              />
              <select value={filters.year} onChange={(e) => setFilters({...filters, year: e.target.value})}>
                <option value="">全部年份</option>
                {years.map(y => <option key={y} value={y}>{y}年</option>)}
              </select>
              <select value={filters.category} onChange={(e) => setFilters({...filters, category: e.target.value})}>
                <option value="">全部分类</option>
                <option value="风景">风景</option>
                <option value="人物">人物</option>
                <option value="建筑">建筑</option>
                <option value="美食">美食</option>
                <option value="纪实">纪实</option>
                <option value="其他">其他</option>
              </select>
            </div>

            {/* 照片网格 */}
            {loading ? (
              <div className="loading">加载中...</div>
            ) : photos.length === 0 ? (
              <div className="empty-state">
                <h3>还没有照片</h3>
                <p>上传你的第一张照片开始体验EXIF解析功能</p>
              </div>
            ) : (
              <div className="photo-grid">
                {photos.map(photo => (
                  <div key={photo.id} className="photo-card">
                    <img src={photo.filepath} alt={photo.original_name} />
                    <div className="photo-info">
                      <h4>{photo.original_name}</h4>
                      <div className="photo-meta">
                        {photo.model && <span>{photo.model}</span>}
                        {photo.f_number && <span>{photo.f_number}</span>}
                        {photo.iso && <span>ISO {photo.iso}</span>}
                        {photo.focal_length && <span>{photo.focal_length}</span>}
                        {photo.latitude && <span>📍 GPS</span>}
                      </div>
                      <div className="photo-actions">
                        <button className="btn-view" onClick={() => setSelectedPhoto(photo)}>查看详情</button>
                        <button className="btn-delete" onClick={() => handleDelete(photo.id)}>删除</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* 地图视图 */}
        {view === 'map' && <Map photos={geoPhotos} onPhotoClick={setSelectedPhoto} />}

        {/* 时间线视图 */}
        {view === 'timeline' && (
          <div className="timeline">
            <h3>📅 按时间浏览</h3>
            <div className="timeline-items">
              {stats.byMonth.map(item => (
                <div 
                  key={`${item.year}-${item.month}`} 
                  className="timeline-item"
                  onClick={() => setFilters({...filters, year: item.year, month: item.month})}
                >
                  <div className="year">{item.year}</div>
                  <div className="month">{item.month}月</div>
                  <div className="count">{item.count}张</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* 照片详情弹窗 */}
      {selectedPhoto && (
        <PhotoModal 
          photo={selectedPhoto} 
          onClose={() => setSelectedPhoto(null)}
          onDelete={handleDelete}
          onUpdateCategory={handleUpdateCategory}
        />
      )}
    </div>
  )
}

export default App