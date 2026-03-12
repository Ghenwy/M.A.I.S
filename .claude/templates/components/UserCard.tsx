/**
 * UserCard Component - MAIS+ Benchmark Reference
 *
 * Fetches and displays user data with:
 * - Loading skeleton state
 * - Error handling with retry button
 * - AbortController for cleanup on unmount
 * - TypeScript strict mode, no innerHTML
 * - MAIS+ patterns: composition, custom hooks, proper state management
 */

import React, { useState, useEffect, useCallback } from 'react'

/**
 * User data structure from API
 */
interface User {
  id: string
  name: string
  email: string
  avatar: string
}

/**
 * UserCard component props
 */
interface UserCardProps {
  userId: string
}

/**
 * Custom hook for fetching user data
 * Handles loading, error, and cleanup via AbortController
 */
function useUserQuery(userId: string) {
  const [data, setData] = useState<User | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchUser = useCallback(
    async (signal: AbortSignal) => {
      setLoading(true)
      setError(null)
      setData(null)

      try {
        const response = await fetch(`/api/users/${userId}`, { signal })

        if (!response.ok) {
          throw new Error(`Failed to fetch user: ${response.statusText}`)
        }

        const userData: User = await response.json()
        setData(userData)
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          // Request was aborted, ignore
          return
        }
        setError(err instanceof Error ? err : new Error('Unknown error occurred'))
      } finally {
        setLoading(false)
      }
    },
    [userId]
  )

  useEffect(() => {
    const controller = new AbortController()

    fetchUser(controller.signal)

    return () => {
      controller.abort()
    }
  }, [userId, fetchUser])

  const refetch = useCallback(async () => {
    const controller = new AbortController()
    await fetchUser(controller.signal)
  }, [fetchUser])

  return { data, loading, error, refetch }
}

/**
 * Skeleton loader component for loading state
 */
function UserCardSkeleton(): React.ReactElement {
  return (
    <div className="user-card user-card--skeleton">
      <div className="user-card__avatar-skeleton"></div>
      <div className="user-card__content">
        <div className="user-card__name-skeleton"></div>
        <div className="user-card__email-skeleton"></div>
      </div>
    </div>
  )
}

/**
 * Error state component with retry button
 */
interface UserCardErrorProps {
  error: Error
  onRetry: () => void
}

function UserCardError({
  error,
  onRetry,
}: UserCardErrorProps): React.ReactElement {
  return (
    <div className="user-card user-card--error" role="alert">
      <div className="user-card__error-icon">!</div>
      <div className="user-card__error-content">
        <h3 className="user-card__error-title">Failed to load user</h3>
        <p className="user-card__error-message">{error.message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="user-card__retry-button"
        aria-label="Retry loading user"
      >
        Retry
      </button>
    </div>
  )
}

/**
 * Main UserCard component
 *
 * @param userId - ID of the user to fetch and display
 * @returns Rendered card with user info or loading/error states
 */
export function UserCard({ userId }: UserCardProps): React.ReactElement {
  const { data, loading, error, refetch } = useUserQuery(userId)

  if (loading) {
    return <UserCardSkeleton />
  }

  if (error) {
    return <UserCardError error={error} onRetry={refetch} />
  }

  if (!data) {
    return (
      <div className="user-card user-card--empty" role="status">
        <p>No user data available</p>
      </div>
    )
  }

  return (
    <div className="user-card">
      <img
        src={data.avatar}
        alt={data.name}
        className="user-card__avatar"
        loading="lazy"
      />
      <div className="user-card__content">
        <h2 className="user-card__name">{data.name}</h2>
        <a href={`mailto:${data.email}`} className="user-card__email">
          {data.email}
        </a>
      </div>
    </div>
  )
}

export default UserCard
