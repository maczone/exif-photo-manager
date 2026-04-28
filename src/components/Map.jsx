import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// 修复 Leaflet 默认图标问题
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

function Map({ photos, onPhotoClick }) {
  const mapRef = useRef(null)
  const mapInstance = useRef(null)

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return

    // 初始化地图（中国中心位置）
    mapInstance.current = L.map(mapRef.current).setView([35.8617, 104.1954], 4)

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(mapInstance.current)

    // 添加照片标记
    photos.forEach(photo => {
      if (photo.latitude && photo.longitude) {
        const marker = L.marker([photo.latitude, photo.longitude]).addTo(mapInstance.current)
        
        marker.bindPopup(`
          <div style="text-align: center;">
            <img src="${photo.filepath}" style="width: 150px; height: 100px; object-fit: cover; border-radius: 4px;" />
            <p style="margin: 8px 0 0; font-size: 12px;">${photo.original_name}</p>
            <button onclick="window.openPhoto(${photo.id})" style="
              margin-top: 8px;
              padding: 4px 12px;
              background: #667eea;
              color: white;
              border: none;
              border-radius: 4px;
              cursor: pointer;
            ">查看详情</button>
          </div>
        `)
      }
    })

    // 全屏显示所有标记
    if (photos.length > 0) {
      const bounds = L.latLngBounds(photos.map(p => [p.latitude, p.longitude]))
      mapInstance.current.fitBounds(bounds, { padding: [50, 50] })
    }

    // 暴露点击处理函数
    window.openPhoto = (id) => {
      const photo = photos.find(p => p.id === id)
      if (photo) onPhotoClick(photo)
    }

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove()
        mapInstance.current = null
      }
    }
  }, [photos, onPhotoClick])

  return (
    <div className="map-container">
      <h3>📍 照片地理分布（共{photos.length}张带GPS信息）</h3>
      <div ref={mapRef} id="map"></div>
    </div>
  )
}

export default Map