FROM golang:alpine AS builder
WORKDIR /app
COPY go.* ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o belio-api ./cmd/api
RUN CGO_ENABLED=0 GOOS=linux go build -o seed ./cmd/seed

FROM alpine:3.21
WORKDIR /app
RUN apk add --no-cache ca-certificates tzdata
COPY --from=builder /app/belio-api /app/belio-api
COPY --from=builder /app/seed /app/seed
COPY --from=builder /app/migrations /app/migrations
RUN mkdir -p /app/uploads/ktp /app/uploads/products
EXPOSE 8080
CMD ["/app/belio-api"]