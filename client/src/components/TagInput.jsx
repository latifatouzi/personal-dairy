import { useState } from 'react'
import { X } from 'lucide-react'

const MAX_TAGS = 8

function TagInput({ tags, onChange }) {
  const [text, setText] = useState('')

  function addTag() {
    const tag = text.trim().toLowerCase().replace(/^#/, '')

    if (tag !== '' && !tags.includes(tag) && tags.length < MAX_TAGS) {
      onChange([...tags, tag])
    }
    setText('')
  }

  function removeTag(tagToRemove) {
    onChange(tags.filter((tag) => tag !== tagToRemove))
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      addTag()
    }
  }

  return (
    <div className="tag-input">
      {tags.map((tag) => (
        <span key={tag} className="tag-chip">
          #{tag}
          <button type="button" onClick={() => removeTag(tag)} aria-label={`Remove ${tag}`}>
            <X size={12} />
          </button>
        </span>
      ))}

      <input
        type="text"
        value={text}
        placeholder={tags.length < MAX_TAGS ? 'Add a tag and press Enter' : 'Tag limit reached'}
        disabled={tags.length >= MAX_TAGS}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={addTag}
      />
    </div>
  )
}

export default TagInput
