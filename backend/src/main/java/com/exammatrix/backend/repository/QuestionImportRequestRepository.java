package com.exammatrix.backend.repository;

import com.exammatrix.backend.entity.QuestionImportRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface QuestionImportRequestRepository extends JpaRepository<QuestionImportRequest, UUID> {
    Optional<QuestionImportRequest> findByActor_IdAndRequestId(UUID actorId, UUID requestId);

    long countByActor_Id(UUID actorId);
}
