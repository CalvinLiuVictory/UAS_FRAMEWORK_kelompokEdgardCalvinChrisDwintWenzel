package community

import (
	"context"

	"github.com/google/uuid"
	"github.com/org-tim/belio/backend/internal/db"
)

type Service struct {
	q *db.Queries
}

func NewService(q *db.Queries) *Service {
	return &Service{q: q}
}

func (s *Service) GetUserCommunity(ctx context.Context, userID uuid.UUID) (*db.Community, error) {
	c, err := s.q.GetUserCommunity(ctx, userID)
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func (s *Service) MemberIDs(ctx context.Context, communityID uuid.UUID) ([]uuid.UUID, error) {
	return s.q.ListCommunityMemberIDs(ctx, communityID)
}
