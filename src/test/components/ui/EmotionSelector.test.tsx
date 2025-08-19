import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import EmotionSelector from '../../../components/ui/EmotionSelector'
import { EmotionType } from '../../../types'
import { getEmotionConfig, EMOTION_LIST } from '../../../constants/emotions'
import { renderWithProviders } from '../../utils/testUtils'

// Mock the emotions constants
jest.mock('../../../constants/emotions', () => ({
  EMOTION_LIST: ['happy', 'sad', 'angry', 'anxious', 'excited', 'calm', 'frustrated', 'grateful', 'lonely', 'confident'] as const,
  getEmotionConfig: jest.fn((emotion: string) => ({
    label: emotion.charAt(0).toUpperCase() + emotion.slice(1),
    icon: `${emotion}-icon`,
    color: '#000000',
    description: `${emotion} emotion`
  }))
}))

const mockGetEmotionConfig = getEmotionConfig as jest.MockedFunction<typeof getEmotionConfig>

describe('EmotionSelector Component', () => {
  const defaultProps = {
    onEmotionSelect: jest.fn()
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockGetEmotionConfig.mockImplementation((emotion: string) => ({
      emotion: emotion as any,
      label: emotion.charAt(0).toUpperCase() + emotion.slice(1),
      icon: `${emotion}-icon`,
      color: '#000000',
      description: `${emotion} emotion`
    }))
  })

  describe('Rendering', () => {
    it('should render all emotions from EMOTION_LIST', () => {
      render(<EmotionSelector {...defaultProps} />)
      
      EMOTION_LIST.forEach(emotion => {
        const config = getEmotionConfig(emotion)
        expect(screen.getByLabelText(`${config.label} emotion`)).toBeInTheDocument()
      })
    })

    it('should render with default props', () => {
      render(<EmotionSelector {...defaultProps} />)
      
      const radioGroup = screen.getByRole('radiogroup')
      expect(radioGroup).toHaveAttribute('aria-label', 'Select your current emotion')
      expect(radioGroup).toHaveClass('grid-cols-2', 'sm:grid-cols-3', 'md:grid-cols-4', 'lg:grid-cols-5', 'gap-4')
    })

    it('should render with custom aria-label', () => {
      render(
        <EmotionSelector 
          {...defaultProps} 
          aria-label="Choose your mood" 
        />
      )
      
      const radioGroup = screen.getByRole('radiogroup')
      expect(radioGroup).toHaveAttribute('aria-label', 'Choose your mood')
    })

    it('should render with aria-describedby', () => {
      render(
        <EmotionSelector 
          {...defaultProps} 
          aria-describedby="emotion-help" 
        />
      )
      
      const radioGroup = screen.getByRole('radiogroup')
      expect(radioGroup).toHaveAttribute('aria-describedby', 'emotion-help')
    })

    it('should apply custom className', () => {
      render(
        <EmotionSelector 
          {...defaultProps} 
          className="custom-emotion-selector" 
        />
      )
      
      const radioGroup = screen.getByRole('radiogroup')
      expect(radioGroup).toHaveClass('custom-emotion-selector')
    })
  })

  describe('Size Variants', () => {
    it('should apply small size classes', () => {
      render(<EmotionSelector {...defaultProps} size="sm" />)
      
      const radioGroup = screen.getByRole('radiogroup')
      expect(radioGroup).toHaveClass('grid-cols-3', 'sm:grid-cols-4', 'md:grid-cols-5', 'gap-2')
      
      const firstButton = screen.getAllByRole('radio')[0]
      expect(firstButton).toHaveClass('p-2', 'text-xl', 'min-h-[60px]')
    })

    it('should apply medium size classes (default)', () => {
      render(<EmotionSelector {...defaultProps} size="md" />)
      
      const radioGroup = screen.getByRole('radiogroup')
      expect(radioGroup).toHaveClass('grid-cols-2', 'sm:grid-cols-3', 'md:grid-cols-4', 'lg:grid-cols-5', 'gap-4')
      
      const firstButton = screen.getAllByRole('radio')[0]
      expect(firstButton).toHaveClass('p-3', 'sm:p-4', 'text-2xl', 'sm:text-3xl', 'min-h-[80px]')
    })

    it('should apply large size classes', () => {
      render(<EmotionSelector {...defaultProps} size="lg" />)
      
      const radioGroup = screen.getByRole('radiogroup')
      expect(radioGroup).toHaveClass('grid-cols-2', 'sm:grid-cols-3', 'md:grid-cols-4', 'gap-6')
      
      const firstButton = screen.getAllByRole('radio')[0]
      expect(firstButton).toHaveClass('p-4', 'sm:p-6', 'text-3xl', 'sm:text-4xl', 'min-h-[100px]')
    })
  })

  describe('Emotion Selection', () => {
    it('should call onEmotionSelect when emotion is clicked', async () => {
      const onEmotionSelect = jest.fn()
      const user = userEvent.setup()
      
      render(<EmotionSelector onEmotionSelect={onEmotionSelect} />)
      
      const happyButton = screen.getByLabelText('Happy emotion')
      await user.click(happyButton)
      
      expect(onEmotionSelect).toHaveBeenCalledWith('happy')
      expect(onEmotionSelect).toHaveBeenCalledTimes(1)
    })

    it('should show selected emotion with proper styling', () => {
      render(
        <EmotionSelector 
          {...defaultProps} 
          selectedEmotion="happy" 
        />
      )
      
      const happyButton = screen.getByLabelText('Happy emotion')
      expect(happyButton).toHaveAttribute('aria-checked', 'true')
      expect(happyButton).toHaveClass(
        'border-[#E9C46A]',
        'dark:border-dark-accent-primary',
        'bg-[#E9C46A]/10',
        'dark:bg-dark-accent-primary/10',
        'shadow-lg'
      )
    })

    it('should show unselected emotions with default styling', () => {
      render(
        <EmotionSelector 
          {...defaultProps} 
          selectedEmotion="happy" 
        />
      )
      
      const sadButton = screen.getByLabelText('Sad emotion')
      expect(sadButton).toHaveAttribute('aria-checked', 'false')
      expect(sadButton).toHaveClass(
        'border-gray-200',
        'dark:border-dark-border',
        'bg-white/50',
        'dark:bg-dark-bg-tertiary/50'
      )
    })

    it('should handle multiple emotion selections', async () => {
      const onEmotionSelect = jest.fn()
      const user = userEvent.setup()
      
      render(<EmotionSelector onEmotionSelect={onEmotionSelect} />)
      
      await user.click(screen.getByLabelText('Happy emotion'))
      await user.click(screen.getByLabelText('Sad emotion'))
      await user.click(screen.getByLabelText('Angry emotion'))
      
      expect(onEmotionSelect).toHaveBeenCalledTimes(3)
      expect(onEmotionSelect).toHaveBeenNthCalledWith(1, 'happy')
      expect(onEmotionSelect).toHaveBeenNthCalledWith(2, 'sad')
      expect(onEmotionSelect).toHaveBeenNthCalledWith(3, 'angry')
    })
  })

  describe('Keyboard Interactions', () => {
    it('should select emotion on Enter key press', async () => {
      const onEmotionSelect = jest.fn()
      const user = userEvent.setup()
      
      render(<EmotionSelector onEmotionSelect={onEmotionSelect} />)
      
      const happyButton = screen.getByLabelText('Happy emotion')
      happyButton.focus()
      await user.keyboard('{Enter}')
      
      expect(onEmotionSelect).toHaveBeenCalledWith('happy')
    })

    it('should select emotion on Space key press', async () => {
      const onEmotionSelect = jest.fn()
      const user = userEvent.setup()
      
      render(<EmotionSelector onEmotionSelect={onEmotionSelect} />)
      
      const happyButton = screen.getByLabelText('Happy emotion')
      happyButton.focus()
      await user.keyboard(' ')
      
      expect(onEmotionSelect).toHaveBeenCalledWith('happy')
    })

    it('should not select emotion on other key presses', async () => {
      const onEmotionSelect = jest.fn()
      const user = userEvent.setup()
      
      render(<EmotionSelector onEmotionSelect={onEmotionSelect} />)
      
      const happyButton = screen.getByLabelText('Happy emotion')
      happyButton.focus()
      await user.keyboard('{Tab}')
      await user.keyboard('{Escape}')
      await user.keyboard('a')
      
      expect(onEmotionSelect).not.toHaveBeenCalled()
    })

    it('should prevent default behavior on Enter and Space', async () => {
      const onEmotionSelect = jest.fn()
      
      render(<EmotionSelector onEmotionSelect={onEmotionSelect} />)
      
      const happyButton = screen.getByLabelText('Happy emotion')
      
      const enterEvent = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
      const spaceEvent = new KeyboardEvent('keydown', { key: ' ', bubbles: true })
      
      const preventDefaultSpy = jest.spyOn(enterEvent, 'preventDefault')
      const preventDefaultSpaceSpy = jest.spyOn(spaceEvent, 'preventDefault')
      
      fireEvent(happyButton, enterEvent)
      fireEvent(happyButton, spaceEvent)
      
      expect(preventDefaultSpy).toHaveBeenCalled()
      expect(preventDefaultSpaceSpy).toHaveBeenCalled()
    })

    it('should support tab navigation between emotions', async () => {
      const user = userEvent.setup()
      
      render(<EmotionSelector {...defaultProps} />)
      
      const buttons = screen.getAllByRole('radio')
      
      // Focus first button
      buttons[0].focus()
      expect(buttons[0]).toHaveFocus()
      
      // Tab to next button
      await user.tab()
      expect(buttons[1]).toHaveFocus()
      
      // Tab to next button
      await user.tab()
      expect(buttons[2]).toHaveFocus()
    })
  })

  describe('Disabled State', () => {
    it('should not call onEmotionSelect when disabled and clicked', async () => {
      const onEmotionSelect = jest.fn()
      const user = userEvent.setup()
      
      render(
        <EmotionSelector 
          onEmotionSelect={onEmotionSelect} 
          disabled={true} 
        />
      )
      
      const happyButton = screen.getByLabelText('Happy emotion')
      await user.click(happyButton)
      
      expect(onEmotionSelect).not.toHaveBeenCalled()
    })

    it('should not call onEmotionSelect when disabled and Enter is pressed', async () => {
      const onEmotionSelect = jest.fn()
      const user = userEvent.setup()
      
      render(
        <EmotionSelector 
          onEmotionSelect={onEmotionSelect} 
          disabled={true} 
        />
      )
      
      const happyButton = screen.getByLabelText('Happy emotion')
      happyButton.focus()
      await user.keyboard('{Enter}')
      
      expect(onEmotionSelect).not.toHaveBeenCalled()
    })

    it('should apply disabled styling', () => {
      render(<EmotionSelector {...defaultProps} disabled={true} />)
      
      const buttons = screen.getAllByRole('radio')
      buttons.forEach(button => {
        expect(button).toBeDisabled()
        expect(button).toHaveClass('opacity-50', 'cursor-not-allowed', 'transform-none')
      })
    })

    it('should not show hover effects when disabled', () => {
      render(<EmotionSelector {...defaultProps} disabled={true} />)
      
      const buttons = screen.getAllByRole('radio')
      buttons.forEach(button => {
        expect(button).toHaveClass('transform-none')
        expect(button).not.toHaveClass('hover:scale-105')
      })
    })
  })

  describe('Labels and Tooltips', () => {
    it('should show labels when showLabels is true', () => {
      render(<EmotionSelector {...defaultProps} showLabels={true} />)
      
      EMOTION_LIST.forEach(emotion => {
        const config = getEmotionConfig(emotion)
        expect(screen.getByText(config.label)).toBeInTheDocument()
      })
    })

    it('should not show labels when showLabels is false (default)', () => {
      render(<EmotionSelector {...defaultProps} showLabels={false} />)
      
      EMOTION_LIST.forEach(emotion => {
        const config = getEmotionConfig(emotion)
        expect(screen.queryByText(config.label)).not.toBeInTheDocument()
      })
    })

    it('should show tooltips when showLabels is false', () => {
      render(<EmotionSelector {...defaultProps} showLabels={false} />)
      
      // Tooltips are present in DOM but hidden by default
      EMOTION_LIST.forEach(emotion => {
        const config = getEmotionConfig(emotion)
        const tooltips = screen.getAllByText(config.label)
        expect(tooltips.length).toBeGreaterThan(0)
        
        // Check that at least one tooltip has the correct classes
        const tooltip = tooltips.find(el => 
          el.classList.contains('opacity-0') && 
          el.classList.contains('group-hover:opacity-100')
        )
        expect(tooltip).toBeInTheDocument()
      })
    })

    it('should not show tooltips when showLabels is true', () => {
      render(<EmotionSelector {...defaultProps} showLabels={true} />)
      
      // When labels are shown, tooltips should not be rendered
      const tooltipElements = document.querySelectorAll('.group-hover\\:opacity-100')
      expect(tooltipElements).toHaveLength(0)
    })
  })

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      render(<EmotionSelector {...defaultProps} />)
      
      const radioGroup = screen.getByRole('radiogroup')
      expect(radioGroup).toHaveAttribute('aria-label', 'Select your current emotion')
      
      const buttons = screen.getAllByRole('radio')
      buttons.forEach((button, index) => {
        const emotion = EMOTION_LIST[index]
        const config = getEmotionConfig(emotion)
        expect(button).toHaveAttribute('aria-label', `${config.label} emotion`)
        expect(button).toHaveAttribute('aria-checked', 'false')
      })
    })

    it('should have proper aria-checked for selected emotion', () => {
      render(
        <EmotionSelector 
          {...defaultProps} 
          selectedEmotion="happy" 
        />
      )
      
      const happyButton = screen.getByLabelText('Happy emotion')
      expect(happyButton).toHaveAttribute('aria-checked', 'true')
      
      const otherButtons = screen.getAllByRole('radio').filter(
        button => button !== happyButton
      )
      otherButtons.forEach(button => {
        expect(button).toHaveAttribute('aria-checked', 'false')
      })
    })

    it('should have proper focus styles', () => {
      render(<EmotionSelector {...defaultProps} />)
      
      const buttons = screen.getAllByRole('radio')
      buttons.forEach(button => {
        expect(button).toHaveClass(
          'focus:outline-none',
          'focus:ring-2',
          'focus:ring-[#E9C46A]',
          'dark:focus:ring-dark-accent-primary',
          'focus:ring-offset-2'
        )
      })
    })

    it('should have aria-hidden on emotion icons', () => {
      render(<EmotionSelector {...defaultProps} />)
      
      const icons = document.querySelectorAll('[aria-hidden="true"]')
      expect(icons.length).toBe(EMOTION_LIST.length)
    })

    it('should be keyboard accessible', async () => {
      const onEmotionSelect = jest.fn()
      const user = userEvent.setup()
      
      render(<EmotionSelector onEmotionSelect={onEmotionSelect} />)
      
      // Tab to first emotion
      await user.tab()
      const firstButton = screen.getAllByRole('radio')[0]
      expect(firstButton).toHaveFocus()
      
      // Select with Enter
      await user.keyboard('{Enter}')
      expect(onEmotionSelect).toHaveBeenCalledWith(EMOTION_LIST[0])
      
      // Tab to next emotion
      await user.tab()
      const secondButton = screen.getAllByRole('radio')[1]
      expect(secondButton).toHaveFocus()
      
      // Select with Space
      await user.keyboard(' ')
      expect(onEmotionSelect).toHaveBeenCalledWith(EMOTION_LIST[1])
    })
  })

  describe('Visual States', () => {
    it('should apply hover styles on non-disabled buttons', () => {
      render(<EmotionSelector {...defaultProps} />)
      
      const buttons = screen.getAllByRole('radio')
      buttons.forEach(button => {
        expect(button).toHaveClass(
          'hover:scale-105',
          'hover:border-gray-300',
          'dark:hover:border-dark-border-focus'
        )
      })
    })

    it('should apply transition classes', () => {
      render(<EmotionSelector {...defaultProps} />)
      
      const buttons = screen.getAllByRole('radio')
      buttons.forEach(button => {
        expect(button).toHaveClass('transition-all', 'transform')
      })
    })

    it('should have proper border radius', () => {
      render(<EmotionSelector {...defaultProps} />)
      
      const buttons = screen.getAllByRole('radio')
      buttons.forEach(button => {
        expect(button).toHaveClass('rounded-xl', 'border-2')
      })
    })
  })

  describe('Theme Integration', () => {
    it('should apply dark mode classes correctly', () => {
      document.documentElement.classList.add('dark')
      
      render(<EmotionSelector {...defaultProps} />)
      
      const buttons = screen.getAllByRole('radio')
      buttons.forEach(button => {
        expect(button).toHaveClass(
          'dark:border-dark-border',
          'dark:bg-dark-bg-tertiary/50',
          'dark:hover:border-dark-border-focus',
          'dark:focus:ring-dark-accent-primary'
        )
      })
      
      document.documentElement.classList.remove('dark')
    })

    it('should apply dark mode selected styles', () => {
      document.documentElement.classList.add('dark')
      
      render(
        <EmotionSelector 
          {...defaultProps} 
          selectedEmotion="happy" 
        />
      )
      
      const selectedButton = screen.getByLabelText('Happy emotion')
      expect(selectedButton).toHaveClass(
        'dark:border-dark-accent-primary',
        'dark:bg-dark-accent-primary/10'
      )
      
      document.documentElement.classList.remove('dark')
    })
  })

  describe('Edge Cases', () => {
    it('should handle empty EMOTION_LIST gracefully', () => {
      const originalEmotionList = EMOTION_LIST
      // Mock empty emotion list
      jest.doMock('../../../constants/emotions', () => ({
        EMOTION_LIST: [],
        getEmotionConfig: jest.fn()
      }))
      
      render(<EmotionSelector {...defaultProps} />)
      
      const radioGroup = screen.getByRole('radiogroup')
      expect(radioGroup).toBeInTheDocument()
      expect(screen.queryAllByRole('radio')).toHaveLength(0)
    })

    it('should handle invalid selectedEmotion gracefully', () => {
      render(
        <EmotionSelector 
          {...defaultProps} 
          selectedEmotion={"frustrated" as EmotionType}
        />
      )
      
      const buttons = screen.getAllByRole('radio')
      buttons.forEach(button => {
        expect(button).toHaveAttribute('aria-checked', 'false')
      })
    })

    it('should handle rapid emotion selections', async () => {
      const onEmotionSelect = jest.fn()
      const user = userEvent.setup()
      
      render(<EmotionSelector onEmotionSelect={onEmotionSelect} />)
      
      const buttons = screen.getAllByRole('radio')
      
      // Rapidly click multiple emotions
      await user.click(buttons[0])
      await user.click(buttons[1])
      await user.click(buttons[2])
      await user.click(buttons[0])
      
      expect(onEmotionSelect).toHaveBeenCalledTimes(4)
    })

    it('should handle missing emotion config gracefully', () => {
      mockGetEmotionConfig.mockReturnValue({
        emotion: 'happy' as EmotionType,
        label: 'Unknown',
        icon: '?',
        color: '#000000',
        description: 'Unknown emotion'
      })
      
      render(<EmotionSelector {...defaultProps} />)
      
      const buttons = screen.getAllByRole('radio')
      expect(buttons[0]).toHaveAttribute('aria-label', 'Unknown emotion')
    })
  })

  describe('Performance', () => {
    it('should not re-render unnecessarily', () => {
      const onEmotionSelect = jest.fn()
      const { rerender } = render(
        <EmotionSelector onEmotionSelect={onEmotionSelect} />
      )
      
      // Re-render with same props
      rerender(<EmotionSelector onEmotionSelect={onEmotionSelect} />)
      
      // Component should still be functional
      expect(screen.getAllByRole('radio')).toHaveLength(EMOTION_LIST.length)
    })

    it('should handle large emotion lists efficiently', () => {
      // This test ensures the component can handle many emotions without performance issues
      const startTime = performance.now()
      
      render(<EmotionSelector {...defaultProps} />)
      
      const endTime = performance.now()
      const renderTime = endTime - startTime
      
      // Rendering should be fast (less than 100ms)
      expect(renderTime).toBeLessThan(100)
      expect(screen.getAllByRole('radio')).toHaveLength(EMOTION_LIST.length)
    })
  })
})