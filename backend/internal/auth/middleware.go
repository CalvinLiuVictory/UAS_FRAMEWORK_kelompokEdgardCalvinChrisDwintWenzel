package auth

import (
	"context"
	"net/http"
)

type contextKey string

const UserContextKey contextKey = "auth_user"

func Authenticate(jwtSecret string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			cookie, err := r.Cookie("belio_session")
			if err != nil || cookie.Value == "" {
				http.Error(w, `{"error":"silakan masuk terlebih dahulu"}`, http.StatusUnauthorized)
				return
			}
			claims, err := ParseToken(jwtSecret, cookie.Value)
			if err != nil {
				http.Error(w, `{"error":"sesi telah kedaluwarsa"}`, http.StatusUnauthorized)
				return
			}
			ctx := context.WithValue(r.Context(), UserContextKey, claims)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

func RequireRole(allowedRoles ...string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			claims, ok := r.Context().Value(UserContextKey).(*Claims)
			if !ok {
				http.Error(w, `{"error":"tidak terautentikasi"}`, http.StatusUnauthorized)
				return
			}
			for _, role := range allowedRoles {
				if claims.Role == role {
					next.ServeHTTP(w, r)
					return
				}
			}
			http.Error(w, `{"error":"akses ditolak untuk peran ini"}`, http.StatusForbidden)
		})
	}
}

func OptionalAuthenticate(jwtSecret string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if cookie, err := r.Cookie("belio_session"); err == nil && cookie.Value != "" {
				if claims, err := ParseToken(jwtSecret, cookie.Value); err == nil {
					ctx := context.WithValue(r.Context(), UserContextKey, claims)
					next.ServeHTTP(w, r.WithContext(ctx))
					return
				}
			}
			next.ServeHTTP(w, r)
		})
	}
}
