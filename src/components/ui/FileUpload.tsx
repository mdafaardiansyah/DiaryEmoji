import React, { useRef } from 'react'
import { Camera, X, Upload, File, Image as ImageIcon } from 'lucide-react'

interface FileUploadProps {
  onFileSelect: (file: File) => void
  onFileRemove?: () => void
  accept?: string
  preview?: string | null
  previewType?: 'image' | 'audio' | 'file'
  placeholder?: string
  icon?: React.ReactNode
  className?: string
  disabled?: boolean
  multiple?: boolean
  maxSize?: number // in MB
  showPreview?: boolean
  'aria-label'?: string
  'aria-describedby'?: string
}

/**
 * Reusable file upload component with drag-and-drop support and preview
 */
const FileUpload: React.FC<FileUploadProps> = ({
  onFileSelect,
  onFileRemove,
  accept = '*/*',
  preview,
  previewType = 'file',
  placeholder = 'Upload file',
  icon,
  className = '',
  disabled = false,
  multiple = false,
  maxSize = 10,
  showPreview = true,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dropZoneRef = React.useRef<HTMLDivElement>(null)
  const [dragOver, setDragOver] = React.useState(false)

  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return
    
    const file = files[0]
    
    // Check file size
    if (file.size > maxSize * 1024 * 1024) {
      alert(`File size must be less than ${maxSize}MB`)
      return
    }
    
    onFileSelect(file)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    if (!disabled) {
      setDragOver(true)
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    
    if (disabled) return
    
    const files = e.dataTransfer.files
    handleFileSelect(files)
  }
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!disabled) {
        fileInputRef.current?.click()
      }
    }
  }

  const handleClick = () => {
    if (!disabled) {
      fileInputRef.current?.click()
    }
  }

  const getDefaultIcon = () => {
    if (accept.includes('image')) return <Camera className="w-5 h-5" />
    if (accept.includes('audio')) return <File className="w-5 h-5" />
    return <Upload className="w-5 h-5" />
  }

  const renderPreview = () => {
    if (!preview || !showPreview) return null

    switch (previewType) {
      case 'image':
        return (
          <div className="relative">
            <img
              src={preview}
              alt="Preview"
              className="w-full h-48 object-cover rounded-lg"
            />
            {onFileRemove && (
              <button
                type="button"
                onClick={onFileRemove}
                className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )
      
      case 'audio':
        return (
          <div className="flex items-center space-x-3 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg transition-colors duration-300">
            <div className="flex-1">
              <p className="text-sm font-medium text-green-800 dark:text-green-400 transition-colors duration-300">
                Audio file uploaded
              </p>
              <audio controls className="mt-2 w-full">
                <source src={preview} type="audio/webm" />
                <source src={preview} type="audio/mp3" />
                <source src={preview} type="audio/wav" />
              </audio>
            </div>
            {onFileRemove && (
              <button
                type="button"
                onClick={onFileRemove}
                className="p-1 bg-red-500 dark:bg-red-600 text-white rounded-full hover:bg-red-600 dark:hover:bg-red-700 transition-colors duration-300"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )
      
      default:
        return (
          <div className="flex items-center space-x-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg transition-colors duration-300">
            <ImageIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div className="flex-1">
              <p className="text-sm font-medium text-blue-800 dark:text-blue-400 transition-colors duration-300">
                File uploaded
              </p>
            </div>
            {onFileRemove && (
              <button
                type="button"
                onClick={onFileRemove}
                className="p-1 bg-red-500 dark:bg-red-600 text-white rounded-full hover:bg-red-600 dark:hover:bg-red-700 transition-colors duration-300"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )
    }
  }

  if (preview && showPreview) {
    return (
      <div className={className}>
        {renderPreview()}
      </div>
    )
  }

  return (
    <div className={className}>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => handleFileSelect(e.target.files)}
        className="sr-only"
        disabled={disabled}
        aria-hidden="true"
      />
      
      <div
        ref={dropZoneRef}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel || `Upload ${multiple ? 'files' : 'file'}. ${accept ? `Accepted formats: ${accept}` : ''} Maximum size: ${maxSize}MB each.`}
        aria-describedby={ariaDescribedBy}
        aria-disabled={disabled}
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onKeyDown={handleKeyDown}
        className={`font-sans w-full p-4 border-2 border-dashed rounded-lg transition-colors duration-300 flex items-center justify-center space-x-2 ${
          dragOver
            ? 'border-[#E9C46A] dark:border-dark-accent-primary bg-[#E9C46A]/10 dark:bg-dark-accent-primary/10'
            : 'border-gray-300 dark:border-dark-border hover:border-[#E9C46A] dark:hover:border-dark-accent-primary'
        } ${
          disabled
            ? 'opacity-50 cursor-not-allowed'
            : 'cursor-pointer text-gray-600 dark:text-dark-text-secondary hover:text-gray-800 dark:hover:text-dark-text-primary'
        } focus:outline-none focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary focus:ring-offset-2`}
      >
        {icon || getDefaultIcon()}
        <span>{placeholder}</span>
      </div>
    </div>
  )
}

export default FileUpload