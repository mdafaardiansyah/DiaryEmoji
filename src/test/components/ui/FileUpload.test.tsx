import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FileUpload from '../../../components/ui/FileUpload'

// Mock alert function
const mockAlert = jest.fn()
global.alert = mockAlert

// Mock file for testing
const createMockFile = (name: string, size: number, type: string): File => {
  const file = new File(['test content'], name, { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

// Mock FileList
const createMockFileList = (files: File[]): FileList => {
  const fileList = {
    length: files.length,
    item: (index: number) => files[index] || null,
    [Symbol.iterator]: function* () {
      for (let i = 0; i < files.length; i++) {
        yield files[i]
      }
    }
  }
  
  files.forEach((file, index) => {
    ;(fileList as any)[index] = file
  })
  
  return fileList as FileList
}

describe('FileUpload', () => {
  const defaultProps = {
    onFileSelect: jest.fn()
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Rendering', () => {
    it('renders with default props', () => {
      render(<FileUpload {...defaultProps} />)
      
      const dropZone = screen.getByRole('button')
      expect(dropZone).toBeInTheDocument()
      expect(dropZone).toHaveTextContent('Upload file')
      
      const fileInput = screen.getByRole('textbox', { hidden: true })
      expect(fileInput).toHaveAttribute('type', 'file')
      expect(fileInput).toHaveAttribute('accept', '*/*')
    })

    it('renders with custom placeholder', () => {
      render(<FileUpload {...defaultProps} placeholder="Choose image" />)
      
      expect(screen.getByText('Choose image')).toBeInTheDocument()
    })

    it('renders with custom className', () => {
      const { container } = render(
        <FileUpload {...defaultProps} className="custom-class" />
      )
      
      expect(container.firstChild).toHaveClass('custom-class')
    })

    it('renders with custom accept attribute', () => {
      render(<FileUpload {...defaultProps} accept="image/*" />)
      
      const fileInput = screen.getByRole('textbox', { hidden: true })
      expect(fileInput).toHaveAttribute('accept', 'image/*')
    })

    it('renders with multiple attribute when multiple is true', () => {
      render(<FileUpload {...defaultProps} multiple />)
      
      const fileInput = screen.getByRole('textbox', { hidden: true })
      expect(fileInput).toHaveAttribute('multiple')
    })
  })

  describe('Icons', () => {
    it('renders camera icon for image accept type', () => {
      render(<FileUpload {...defaultProps} accept="image/*" />)
      
      // Camera icon should be present (from lucide-react)
      const dropZone = screen.getByRole('button')
      expect(dropZone.querySelector('svg')).toBeInTheDocument()
    })

    it('renders file icon for audio accept type', () => {
      render(<FileUpload {...defaultProps} accept="audio/*" />)
      
      const dropZone = screen.getByRole('button')
      expect(dropZone.querySelector('svg')).toBeInTheDocument()
    })

    it('renders upload icon for other accept types', () => {
      render(<FileUpload {...defaultProps} accept="text/*" />)
      
      const dropZone = screen.getByRole('button')
      expect(dropZone.querySelector('svg')).toBeInTheDocument()
    })

    it('renders custom icon when provided', () => {
      const customIcon = <div data-testid="custom-icon">Custom</div>
      render(<FileUpload {...defaultProps} icon={customIcon} />)
      
      expect(screen.getByTestId('custom-icon')).toBeInTheDocument()
    })
  })

  describe('File Selection', () => {
    it('calls onFileSelect when file is selected via input', async () => {
      const user = userEvent.setup()
      const onFileSelect = jest.fn()
      const file = createMockFile('test.jpg', 1024, 'image/jpeg')
      
      render(<FileUpload onFileSelect={onFileSelect} />)
      
      const fileInput = screen.getByRole('textbox', { hidden: true })
      await user.upload(fileInput, file)
      
      expect(onFileSelect).toHaveBeenCalledWith(file)
    })

    it('opens file dialog when drop zone is clicked', async () => {
      const user = userEvent.setup()
      const onFileSelect = jest.fn()
      
      render(<FileUpload onFileSelect={onFileSelect} />)
      
      const dropZone = screen.getByRole('button')
      const fileInput = screen.getByRole('textbox', { hidden: true })
      
      const clickSpy = jest.spyOn(fileInput, 'click')
      
      await user.click(dropZone)
      
      expect(clickSpy).toHaveBeenCalled()
    })

    it('opens file dialog when Enter key is pressed', async () => {
      const user = userEvent.setup()
      
      render(<FileUpload {...defaultProps} />)
      
      const dropZone = screen.getByRole('button')
      const fileInput = screen.getByRole('textbox', { hidden: true })
      
      const clickSpy = jest.spyOn(fileInput, 'click')
      
      dropZone.focus()
      await user.keyboard('{Enter}')
      
      expect(clickSpy).toHaveBeenCalled()
    })

    it('opens file dialog when Space key is pressed', async () => {
      const user = userEvent.setup()
      
      render(<FileUpload {...defaultProps} />)
      
      const dropZone = screen.getByRole('button')
      const fileInput = screen.getByRole('textbox', { hidden: true })
      
      const clickSpy = jest.spyOn(fileInput, 'click')
      
      dropZone.focus()
      await user.keyboard(' ')
      
      expect(clickSpy).toHaveBeenCalled()
    })
  })

  describe('Drag and Drop', () => {
    it('handles dragover event', () => {
      render(<FileUpload {...defaultProps} />)
      
      const dropZone = screen.getByRole('button')
      
      fireEvent.dragOver(dropZone)
      
      // Should add drag over styling
      expect(dropZone).toHaveClass('border-[#E9C46A]')
    })

    it('handles dragleave event', () => {
      render(<FileUpload {...defaultProps} />)
      
      const dropZone = screen.getByRole('button')
      
      fireEvent.dragOver(dropZone)
      fireEvent.dragLeave(dropZone)
      
      // Should remove drag over styling
      expect(dropZone).not.toHaveClass('border-[#E9C46A]')
    })

    it('handles file drop', () => {
      const onFileSelect = jest.fn()
      const file = createMockFile('test.jpg', 1024, 'image/jpeg')
      
      render(<FileUpload onFileSelect={onFileSelect} />)
      
      const dropZone = screen.getByRole('button')
      
      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: createMockFileList([file])
        }
      })
      
      expect(onFileSelect).toHaveBeenCalledWith(file)
    })

    it('prevents default behavior on drag events', () => {
      render(<FileUpload {...defaultProps} />)
      
      const dropZone = screen.getByRole('button')
      
      const dragOverEvent = new Event('dragover', { bubbles: true })
      const preventDefaultSpy = jest.spyOn(dragOverEvent, 'preventDefault')
      
      fireEvent(dropZone, dragOverEvent)
      
      expect(preventDefaultSpy).toHaveBeenCalled()
    })
  })

  describe('File Size Validation', () => {
    it('accepts files within size limit', () => {
      const onFileSelect = jest.fn()
      const file = createMockFile('test.jpg', 5 * 1024 * 1024, 'image/jpeg') // 5MB
      
      render(<FileUpload onFileSelect={onFileSelect} maxSize={10} />)
      
      const dropZone = screen.getByRole('button')
      
      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: createMockFileList([file])
        }
      })
      
      expect(onFileSelect).toHaveBeenCalledWith(file)
      expect(mockAlert).not.toHaveBeenCalled()
    })

    it('rejects files exceeding size limit', () => {
      const onFileSelect = jest.fn()
      const file = createMockFile('test.jpg', 15 * 1024 * 1024, 'image/jpeg') // 15MB
      
      render(<FileUpload onFileSelect={onFileSelect} maxSize={10} />)
      
      const dropZone = screen.getByRole('button')
      
      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: createMockFileList([file])
        }
      })
      
      expect(onFileSelect).not.toHaveBeenCalled()
      expect(mockAlert).toHaveBeenCalledWith('File size must be less than 10MB')
    })

    it('uses custom maxSize value', () => {
      const onFileSelect = jest.fn()
      const file = createMockFile('test.jpg', 3 * 1024 * 1024, 'image/jpeg') // 3MB
      
      render(<FileUpload onFileSelect={onFileSelect} maxSize={2} />)
      
      const dropZone = screen.getByRole('button')
      
      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: createMockFileList([file])
        }
      })
      
      expect(onFileSelect).not.toHaveBeenCalled()
      expect(mockAlert).toHaveBeenCalledWith('File size must be less than 2MB')
    })
  })

  describe('Disabled State', () => {
    it('renders as disabled when disabled prop is true', () => {
      render(<FileUpload {...defaultProps} disabled />)
      
      const dropZone = screen.getByRole('button')
      const fileInput = screen.getByRole('textbox', { hidden: true })
      
      expect(dropZone).toHaveAttribute('aria-disabled', 'true')
      expect(dropZone).toHaveAttribute('tabIndex', '-1')
      expect(dropZone).toHaveClass('opacity-50', 'cursor-not-allowed')
      expect(fileInput).toBeDisabled()
    })

    it('does not respond to clicks when disabled', async () => {
      const user = userEvent.setup()
      const onFileSelect = jest.fn()
      
      render(<FileUpload onFileSelect={onFileSelect} disabled />)
      
      const dropZone = screen.getByRole('button')
      const fileInput = screen.getByRole('textbox', { hidden: true })
      
      const clickSpy = jest.spyOn(fileInput, 'click')
      
      await user.click(dropZone)
      
      expect(clickSpy).not.toHaveBeenCalled()
    })

    it('does not respond to keyboard events when disabled', async () => {
      const user = userEvent.setup()
      
      render(<FileUpload {...defaultProps} disabled />)
      
      const dropZone = screen.getByRole('button')
      const fileInput = screen.getByRole('textbox', { hidden: true })
      
      const clickSpy = jest.spyOn(fileInput, 'click')
      
      await user.type(dropZone, '{Enter}')
      
      expect(clickSpy).not.toHaveBeenCalled()
    })

    it('does not respond to drag events when disabled', () => {
      const onFileSelect = jest.fn()
      const file = createMockFile('test.jpg', 1024, 'image/jpeg')
      
      render(<FileUpload onFileSelect={onFileSelect} disabled />)
      
      const dropZone = screen.getByRole('button')
      
      fireEvent.dragOver(dropZone)
      expect(dropZone).not.toHaveClass('border-[#E9C46A]')
      
      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: createMockFileList([file])
        }
      })
      
      expect(onFileSelect).not.toHaveBeenCalled()
    })
  })

  describe('Preview Functionality', () => {
    describe('Image Preview', () => {
      it('renders image preview when preview and previewType are provided', () => {
        render(
          <FileUpload
            {...defaultProps}
            preview="data:image/jpeg;base64,test"
            previewType="image"
          />
        )
        
        const image = screen.getByRole('img', { name: 'Preview' })
        expect(image).toBeInTheDocument()
        expect(image).toHaveAttribute('src', 'data:image/jpeg;base64,test')
      })

      it('renders remove button for image preview when onFileRemove is provided', async () => {
        const user = userEvent.setup()
        const onFileRemove = jest.fn()
        
        render(
          <FileUpload
            {...defaultProps}
            preview="data:image/jpeg;base64,test"
            previewType="image"
            onFileRemove={onFileRemove}
          />
        )
        
        const removeButton = screen.getByRole('button')
        await user.click(removeButton)
        
        expect(onFileRemove).toHaveBeenCalled()
      })
    })

    describe('Audio Preview', () => {
      it('renders audio preview when previewType is audio', () => {
        render(
          <FileUpload
            {...defaultProps}
            preview="data:audio/mp3;base64,test"
            previewType="audio"
          />
        )
        
        expect(screen.getByText('Audio file uploaded')).toBeInTheDocument()
        
        const audio = screen.getByRole('application') // audio element
        expect(audio).toBeInTheDocument()
        expect(audio).toHaveAttribute('controls')
      })

      it('renders remove button for audio preview when onFileRemove is provided', async () => {
        const user = userEvent.setup()
        const onFileRemove = jest.fn()
        
        render(
          <FileUpload
            {...defaultProps}
            preview="data:audio/mp3;base64,test"
            previewType="audio"
            onFileRemove={onFileRemove}
          />
        )
        
        const removeButton = screen.getByRole('button')
        await user.click(removeButton)
        
        expect(onFileRemove).toHaveBeenCalled()
      })
    })

    describe('File Preview', () => {
      it('renders file preview when previewType is file', () => {
        render(
          <FileUpload
            {...defaultProps}
            preview="test-file.pdf"
            previewType="file"
          />
        )
        
        expect(screen.getByText('File uploaded')).toBeInTheDocument()
      })

      it('renders remove button for file preview when onFileRemove is provided', async () => {
        const user = userEvent.setup()
        const onFileRemove = jest.fn()
        
        render(
          <FileUpload
            {...defaultProps}
            preview="test-file.pdf"
            previewType="file"
            onFileRemove={onFileRemove}
          />
        )
        
        const removeButton = screen.getByRole('button')
        await user.click(removeButton)
        
        expect(onFileRemove).toHaveBeenCalled()
      })
    })

    it('does not render preview when showPreview is false', () => {
      render(
        <FileUpload
          {...defaultProps}
          preview="data:image/jpeg;base64,test"
          previewType="image"
          showPreview={false}
        />
      )
      
      expect(screen.queryByRole('img')).not.toBeInTheDocument()
      expect(screen.getByRole('button')).toHaveTextContent('Upload file')
    })

    it('does not render preview when preview is null', () => {
      render(
        <FileUpload
          {...defaultProps}
          preview={null}
          previewType="image"
        />
      )
      
      expect(screen.queryByRole('img')).not.toBeInTheDocument()
      expect(screen.getByRole('button')).toHaveTextContent('Upload file')
    })
  })

  describe('Accessibility', () => {
    it('has proper ARIA attributes', () => {
      render(<FileUpload {...defaultProps} />)
      
      const dropZone = screen.getByRole('button')
      expect(dropZone).toHaveAttribute('aria-label')
      expect(dropZone).toHaveAttribute('tabIndex', '0')
    })

    it('uses custom aria-label when provided', () => {
      render(
        <FileUpload
          {...defaultProps}
          aria-label="Upload profile picture"
        />
      )
      
      const dropZone = screen.getByRole('button')
      expect(dropZone).toHaveAttribute('aria-label', 'Upload profile picture')
    })

    it('generates descriptive aria-label based on props', () => {
      render(
        <FileUpload
          {...defaultProps}
          accept="image/*"
          multiple
          maxSize={5}
        />
      )
      
      const dropZone = screen.getByRole('button')
      const ariaLabel = dropZone.getAttribute('aria-label')
      
      expect(ariaLabel).toContain('Upload files')
      expect(ariaLabel).toContain('image/*')
      expect(ariaLabel).toContain('5MB')
    })

    it('supports aria-describedby', () => {
      render(
        <FileUpload
          {...defaultProps}
          aria-describedby="upload-help"
        />
      )
      
      const dropZone = screen.getByRole('button')
      expect(dropZone).toHaveAttribute('aria-describedby', 'upload-help')
    })

    it('sets aria-disabled when disabled', () => {
      render(<FileUpload {...defaultProps} disabled />)
      
      const dropZone = screen.getByRole('button')
      expect(dropZone).toHaveAttribute('aria-disabled', 'true')
    })

    it('removes from tab order when disabled', () => {
      render(<FileUpload {...defaultProps} disabled />)
      
      const dropZone = screen.getByRole('button')
      expect(dropZone).toHaveAttribute('tabIndex', '-1')
    })

    it('hides file input from screen readers', () => {
      render(<FileUpload {...defaultProps} />)
      
      const fileInput = screen.getByRole('textbox', { hidden: true })
      expect(fileInput).toHaveAttribute('aria-hidden', 'true')
      expect(fileInput).toHaveClass('sr-only')
    })
  })

  describe('Edge Cases', () => {
    it('handles empty file list', () => {
      const onFileSelect = jest.fn()
      
      render(<FileUpload onFileSelect={onFileSelect} />)
      
      const dropZone = screen.getByRole('button')
      
      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: createMockFileList([])
        }
      })
      
      expect(onFileSelect).not.toHaveBeenCalled()
    })

    it('handles null file list', () => {
      const onFileSelect = jest.fn()
      
      render(<FileUpload onFileSelect={onFileSelect} />)
      
      const fileInput = screen.getByRole('textbox', { hidden: true })
      
      fireEvent.change(fileInput, { target: { files: null } })
      
      expect(onFileSelect).not.toHaveBeenCalled()
    })

    it('handles very large files', () => {
      const onFileSelect = jest.fn()
      const file = createMockFile('huge.zip', 1000 * 1024 * 1024, 'application/zip') // 1GB
      
      render(<FileUpload onFileSelect={onFileSelect} maxSize={10} />)
      
      const dropZone = screen.getByRole('button')
      
      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: createMockFileList([file])
        }
      })
      
      expect(onFileSelect).not.toHaveBeenCalled()
      expect(mockAlert).toHaveBeenCalledWith('File size must be less than 10MB')
    })

    it('handles files with zero size', () => {
      const onFileSelect = jest.fn()
      const file = createMockFile('empty.txt', 0, 'text/plain')
      
      render(<FileUpload onFileSelect={onFileSelect} />)
      
      const dropZone = screen.getByRole('button')
      
      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: createMockFileList([file])
        }
      })
      
      expect(onFileSelect).toHaveBeenCalledWith(file)
    })

    it('handles multiple files when multiple is false', () => {
      const onFileSelect = jest.fn()
      const file1 = createMockFile('test1.jpg', 1024, 'image/jpeg')
      const file2 = createMockFile('test2.jpg', 1024, 'image/jpeg')
      
      render(<FileUpload onFileSelect={onFileSelect} multiple={false} />)
      
      const dropZone = screen.getByRole('button')
      
      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: createMockFileList([file1, file2])
        }
      })
      
      // Should only select the first file
      expect(onFileSelect).toHaveBeenCalledWith(file1)
      expect(onFileSelect).toHaveBeenCalledTimes(1)
    })

    it('handles rapid file selections', async () => {
      const user = userEvent.setup()
      const onFileSelect = jest.fn()
      const file1 = createMockFile('test1.jpg', 1024, 'image/jpeg')
      const file2 = createMockFile('test2.jpg', 1024, 'image/jpeg')
      
      render(<FileUpload onFileSelect={onFileSelect} />)
      
      const fileInput = screen.getByRole('textbox', { hidden: true })
      
      await user.upload(fileInput, file1)
      await user.upload(fileInput, file2)
      
      expect(onFileSelect).toHaveBeenCalledTimes(2)
      expect(onFileSelect).toHaveBeenNthCalledWith(1, file1)
      expect(onFileSelect).toHaveBeenNthCalledWith(2, file2)
    })
  })

  describe('Theme Integration', () => {
    it('applies dark mode classes', () => {
      render(<FileUpload {...defaultProps} />)
      
      const dropZone = screen.getByRole('button')
      expect(dropZone).toHaveClass(
        'dark:border-dark-border',
        'dark:hover:border-dark-accent-primary',
        'dark:text-dark-text-secondary',
        'dark:hover:text-dark-text-primary',
        'dark:focus:ring-dark-accent-primary'
      )
    })

    it('applies transition classes', () => {
      render(<FileUpload {...defaultProps} />)
      
      const dropZone = screen.getByRole('button')
      expect(dropZone).toHaveClass('transition-colors', 'duration-300')
    })

    it('applies dark mode classes to preview elements', () => {
      render(
        <FileUpload
          {...defaultProps}
          preview="data:audio/mp3;base64,test"
          previewType="audio"
          onFileRemove={jest.fn()}
        />
      )
      
      const previewContainer = screen.getByText('Audio file uploaded').parentElement?.parentElement
      expect(previewContainer).toHaveClass('dark:bg-green-900/20')
      
      const removeButton = screen.getByRole('button')
      expect(removeButton).toHaveClass(
        'dark:bg-red-600',
        'dark:hover:bg-red-700',
        'duration-300'
      )
    })
  })
})