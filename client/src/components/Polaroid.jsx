function Polaroid({ image, caption, date, tilt = 0 }) {
  return (
    <figure className="polaroid" style={{ '--tilt': `${tilt}deg` }}>
      <div className="polaroid-photo">
        {image ? (
          <img src={image} alt={caption || 'Memory'} />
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