import { useState } from 'react'

function Polaroid({ image, caption, date, tilt = 0 }) {
  const [broken, setBroken] = useState(false)

  return (
    <figure className="polaroid" style={{ '--tilt': `${tilt}deg` }}>
      <div className="polaroid-photo">
        {image && !broken ? (
          <img
            src={image}
            alt={caption || 'Memory'}
            loading="lazy"
            onError={() => setBroken(true)}
          />
        ) : (
          <span className="polaroid-placeholder">📷</span>
        )}
      </div>
      <figcaption>
        <span className="handwritten polaroid-caption">{caption}</span>
        {date && <span className="polaroid-date">{date}</span>}
      </figcaption>
    </figure>
  )
}

export default Polaroid