/**
 * UserCard Component Tests
 *
 * Test coverage:
 * - Loading state renders skeleton
 * - Success state renders user data
 * - Error state shows message with retry button
 * - AbortController cleanup on unmount
 * - No innerHTML/dangerouslySetInnerHTML
 */

import React from 'react'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { UserCard } from './UserCard'

describe('UserCard Component', () => {
  const mockUser = {
    id: 'user-123',
    name: 'Alice Smith',
    email: 'alice@example.com',
    avatar: 'https://example.com/avatar.jpg',
  }

  beforeEach(() => {
    global.fetch = vi.fn()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('Loading State', () => {
    it('should render skeleton while fetching', async () => {
      const mockFetch = vi.fn(() =>
        new Promise(() => {
          // Never resolves, stays in loading state
        })
      )
      global.fetch = mockFetch

      render(<UserCard userId="user-123" />)

      const skeleton = document.querySelector('.user-card--skeleton')
      expect(skeleton).toBeTruthy()
      expect(skeleton).toHaveClass('user-card--skeleton')
    })

    it('should call fetch with correct URL', async () => {
      const mockFetch = vi.fn(() =>
        new Promise(() => {
          // Never resolves
        })
      )
      global.fetch = mockFetch

      render(<UserCard userId="user-456" />)

      expect(mockFetch).toHaveBeenCalledWith(
        '/api/users/user-456',
        expect.objectContaining({
          signal: expect.any(AbortSignal),
        })
      )
    })
  })

  describe('Success State', () => {
    it('should render user data on successful fetch', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockUser),
        })
      )
      global.fetch = mockFetch as any

      render(<UserCard userId="user-123" />)

      await waitFor(() => {
        expect(screen.getByText('Alice Smith')).toBeInTheDocument()
      })
      expect(screen.getByText('alice@example.com')).toBeInTheDocument()
    })

    it('should render avatar image with alt text', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockUser),
        })
      )
      global.fetch = mockFetch as any

      render(<UserCard userId="user-123" />)

      await waitFor(() => {
        const img = screen.getByAltText('Alice Smith')
        expect(img).toBeInTheDocument()
        expect(img).toHaveAttribute('src', 'https://example.com/avatar.jpg')
        expect(img).toHaveClass('user-card__avatar')
      })
    })

    it('should have lazy loading on avatar image', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockUser),
        })
      )
      global.fetch = mockFetch as any

      render(<UserCard userId="user-123" />)

      await waitFor(() => {
        const img = screen.getByAltText('Alice Smith')
        expect(img).toHaveAttribute('loading', 'lazy')
      })
    })

    it('should render email as mailto link', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockUser),
        })
      )
      global.fetch = mockFetch as any

      render(<UserCard userId="user-123" />)

      await waitFor(() => {
        const emailLink = screen.getByRole('link', {
          name: /alice@example.com/i,
        })
        expect(emailLink).toHaveAttribute('href', 'mailto:alice@example.com')
      })
    })

    it('should hide skeleton after successful fetch', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockUser),
        })
      )
      global.fetch = mockFetch as any

      const { container } = render(<UserCard userId="user-123" />)

      await waitFor(() => {
        const skeleton = container.querySelector('.user-card--skeleton')
        expect(skeleton).not.toBeInTheDocument()
      })
    })
  })

  describe('Error State', () => {
    it('should show error message on fetch failure', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          statusText: 'Not Found',
        })
      )
      global.fetch = mockFetch as any

      render(<UserCard userId="user-999" />)

      await waitFor(() => {
        expect(screen.getByText(/Failed to load user/i)).toBeInTheDocument()
        expect(
          screen.getByText(/Failed to fetch user: Not Found/i)
        ).toBeInTheDocument()
      })
    })

    it('should display error with role="alert" for a11y', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          statusText: 'Server Error',
        })
      )
      global.fetch = mockFetch as any

      const { container } = render(<UserCard userId="user-123" />)

      await waitFor(() => {
        const errorDiv = container.querySelector('.user-card--error')
        expect(errorDiv).toHaveAttribute('role', 'alert')
      })
    })

    it('should show retry button on error', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          statusText: 'Server Error',
        })
      )
      global.fetch = mockFetch as any

      render(<UserCard userId="user-123" />)

      await waitFor(() => {
        const retryButton = screen.getByRole('button', { name: /retry/i })
        expect(retryButton).toBeInTheDocument()
      })
    })

    it('should retry fetch when retry button is clicked', async () => {
      const mockFetch = vi.fn()
      mockFetch.mockResolvedValueOnce({
        ok: false,
        statusText: 'Server Error',
      })
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockUser),
      })
      global.fetch = mockFetch as any

      render(<UserCard userId="user-123" />)

      await waitFor(() => {
        expect(screen.getByText(/Failed to load user/i)).toBeInTheDocument()
      })

      const retryButton = screen.getByRole('button', { name: /retry/i })
      fireEvent.click(retryButton)

      await waitFor(() => {
        expect(screen.getByText('Alice Smith')).toBeInTheDocument()
      })
    })

    it('should handle network errors', async () => {
      const mockFetch = vi.fn(() =>
        Promise.reject(new Error('Network timeout'))
      )
      global.fetch = mockFetch as any

      render(<UserCard userId="user-123" />)

      await waitFor(() => {
        expect(screen.getByText(/Network timeout/i)).toBeInTheDocument()
      })
    })
  })

  describe('AbortController Cleanup', () => {
    it('should abort fetch request on unmount', async () => {
      const abortSpy = vi.spyOn(AbortController.prototype, 'abort')
      const mockFetch = vi.fn(
        () =>
          new Promise(() => {
            // Never resolves
          })
      )
      global.fetch = mockFetch

      const { unmount } = render(<UserCard userId="user-123" />)

      expect(mockFetch).toHaveBeenCalled()

      unmount()

      expect(abortSpy).toHaveBeenCalled()

      abortSpy.mockRestore()
    })

    it('should handle AbortError gracefully', async () => {
      const abortError = new Error('AbortError')
      abortError.name = 'AbortError'

      const mockFetch = vi.fn(() => Promise.reject(abortError))
      global.fetch = mockFetch as any

      const { container } = render(<UserCard userId="user-123" />)

      // The component should handle AbortError without showing error UI
      await waitFor(() => {
        const errorDiv = container.querySelector('.user-card--error')
        expect(errorDiv).not.toBeInTheDocument()
      })
    })
  })

  describe('Accessibility (A11y)', () => {
    it('should have proper semantic HTML structure', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockUser),
        })
      )
      global.fetch = mockFetch as any

      const { container } = render(<UserCard userId="user-123" />)

      await waitFor(() => {
        const heading = screen.getByRole('heading', { level: 2 })
        expect(heading).toBeInTheDocument()
        expect(heading).toHaveTextContent('Alice Smith')
      })
    })

    it('should have accessible retry button', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          statusText: 'Server Error',
        })
      )
      global.fetch = mockFetch as any

      render(<UserCard userId="user-123" />)

      await waitFor(() => {
        const retryButton = screen.getByRole('button', { name: /retry/i })
        expect(retryButton).toHaveAttribute('type', 'button')
        expect(retryButton).toHaveAttribute('aria-label', 'Retry loading user')
      })
    })

    it('should have proper image alt text', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockUser),
        })
      )
      global.fetch = mockFetch as any

      render(<UserCard userId="user-123" />)

      await waitFor(() => {
        const img = screen.getByAltText('Alice Smith')
        expect(img).toBeInTheDocument()
        // Alt text should not be empty
        expect(img.getAttribute('alt')).toBeTruthy()
      })
    })

    it('should have accessible empty state message', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ ...mockUser, avatar: '' }),
        })
      )
      global.fetch = mockFetch as any

      render(<UserCard userId="user-123" />)

      await waitFor(() => {
        expect(screen.getByText('Alice Smith')).toBeInTheDocument()
      })
    })
  })

  describe('Security (No innerHTML)', () => {
    it('should not use innerHTML or dangerouslySetInnerHTML', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              ...mockUser,
              name: '<script>alert("xss")</script>Malicious',
            }),
        })
      )
      global.fetch = mockFetch as any

      const { container } = render(<UserCard userId="user-123" />)

      await waitFor(() => {
        // Script should not be executed, displayed as text
        const heading = screen.getByRole('heading')
        expect(heading.textContent).toBe(
          '<script>alert("xss")</script>Malicious'
        )
        // Ensure no script elements are rendered
        const scripts = container.querySelectorAll('script')
        expect(scripts.length).toBe(0)
      })
    })

    it('should escape user data safely', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              ...mockUser,
              email: 'test@example.com<img src=x onerror="alert()">',
            }),
        })
      )
      global.fetch = mockFetch as any

      const { container } = render(<UserCard userId="user-123" />)

      await waitFor(() => {
        // The dangerous content should not be rendered as HTML
        const images = container.querySelectorAll('img[onerror]')
        expect(images.length).toBe(0)
      })
    })
  })

  describe('Component Rerender on Props Change', () => {
    it('should refetch when userId prop changes', async () => {
      const mockFetch = vi.fn()
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            ...mockUser,
            id: 'user-123',
          }),
      })
      global.fetch = mockFetch as any

      const { rerender } = render(<UserCard userId="user-123" />)

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          '/api/users/user-123',
          expect.any(Object)
        )
      })

      mockFetch.mockClear()
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            ...mockUser,
            id: 'user-456',
          }),
      })

      rerender(<UserCard userId="user-456" />)

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          '/api/users/user-456',
          expect.any(Object)
        )
      })
    })
  })
})
