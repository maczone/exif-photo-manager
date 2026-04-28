function PhotoModal({ photo, onClose, onDelete, onUpdateCategory }) {
  const formatDate = (dateStr) => {
    if (!dateStr) return '未知'
    const date = new Date(dateStr)
    return date.toLocaleString('zh-CN')
  }

  const formatSize = (bytes) => {
    if (!bytes) return '未知'
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{photo.original_name}</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">
          <div>
            <img src={photo.filepath} alt={photo.original_name} />
          </div>
          <div className="exif-details">
            <h4>📷 相机信息</h4>
            <div className="exif-item">
              <span className="label">品牌</span>
              <span className="value">{photo.make || '未知'}</span>
            </div>
            <div className="exif-item">
              <span className="label">型号</span>
              <span className="value">{photo.model || '未知'}</span>
            </div>

            <h4>⚙️ 拍摄参数</h4>
            <div className="exif-item">
              <span className="label">光圈</span>
              <span className="value">{photo.f_number || '未知'}</span>
            </div>
            <div className="exif-item">
              <span className="label">快门</span>
              <span className="value">{photo.exposure_time || '未知'}</span>
            </div>
            <div className="exif-item">
              <span className="label">ISO</span>
              <span className="value">{photo.iso || '未知'}</span>
            </div>
            <div className="exif-item">
              <span className="label">焦距</span>
              <span className="value">{photo.focal_length || '未知'}</span>
            </div>

            <h4>📅 时间信息</h4>
            <div className="exif-item">
              <span className="label">拍摄时间</span>
              <span className="value">{formatDate(photo.date_taken)}</span>
            </div>

            <h4>📍 位置信息</h4>
            <div className="exif-item">
              <span className="label">纬度</span>
              <span className="value">{photo.latitude?.toFixed(6) || '无GPS'}</span>
            </div>
            <div className="exif-item">
              <span className="label">经度</span>
              <span className="value">{photo.longitude?.toFixed(6) || '无GPS'}</span>
            </div>

            <h4>📐 文件信息</h4>
            <div className="exif-item">
              <span className="label">分辨率</span>
              <span className="value">{photo.width && photo.height ? `${photo.width}×${photo.height}` : '未知'}</span>
            </div>
            <div className="exif-item">
              <span className="label">文件大小</span>
              <span className="value">{formatSize(photo.file_size)}</span>
            </div>

            <h4>🏷️ 分类管理</h4>
            <select 
              value={photo.category || ''}
              onChange={(e) => onUpdateCategory(photo.id, e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ddd' }}
            >
              <option value="">未分类</option>
              <option value="风景">风景</option>
              <option value="人物">人物</option>
              <option value="建筑">建筑</option>
              <option value="美食">美食</option>
              <option value="纪实">纪实</option>
              <option value="其他">其他</option>
            </select>

            <div style={{ marginTop: '20px' }}>
              <button 
                onClick={() => onDelete(photo.id)}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: '#ff6b6b',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                🗑️ 删除照片
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PhotoModal