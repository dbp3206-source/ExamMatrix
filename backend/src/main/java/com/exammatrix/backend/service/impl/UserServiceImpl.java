package com.exammatrix.backend.service.impl;

import com.exammatrix.backend.dto.request.CreateUserRequest;
import com.exammatrix.backend.dto.request.UpdateUserRequest;
import com.exammatrix.backend.dto.request.UpdateUserStatusRequest;
import com.exammatrix.backend.dto.response.PageResponse;
import com.exammatrix.backend.dto.response.UserDetailResponse;
import com.exammatrix.backend.dto.response.UserResponse;
import com.exammatrix.backend.entity.Role;
import com.exammatrix.backend.entity.StudentExamAttempt;
import com.exammatrix.backend.entity.StudentFeedback;
import com.exammatrix.backend.entity.StudentNameWarning;
import com.exammatrix.backend.entity.StudentTeacherAssignment;
import com.exammatrix.backend.entity.TeacherClass;
import com.exammatrix.backend.entity.User;
import com.exammatrix.backend.entity.UserVisitSession;
import com.exammatrix.backend.entity.enums.AttemptStatus;
import com.exammatrix.backend.entity.enums.ClassJoinMode;
import com.exammatrix.backend.entity.enums.StudentAssignmentStatus;
import com.exammatrix.backend.entity.enums.UserStatus;
import com.exammatrix.backend.repository.ExamMatrixRepository;
import com.exammatrix.backend.repository.ExamPaperRepository;
import com.exammatrix.backend.repository.QuestionImportRequestRepository;
import com.exammatrix.backend.repository.QuestionRepository;
import com.exammatrix.backend.repository.RoleRepository;
import com.exammatrix.backend.repository.StudentExamAttemptRepository;
import com.exammatrix.backend.repository.StudentFeedbackRecipientRepository;
import com.exammatrix.backend.repository.StudentFeedbackRepository;
import com.exammatrix.backend.repository.StudentNameWarningRepository;
import com.exammatrix.backend.repository.StudentTeacherAssignmentRepository;
import com.exammatrix.backend.repository.TeacherClassRepository;
import com.exammatrix.backend.repository.UserRepository;
import com.exammatrix.backend.repository.UserVisitSessionRepository;
import com.exammatrix.backend.security.RolePolicy;
import com.exammatrix.backend.service.ScoreScaleService;
import com.exammatrix.backend.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserServiceImpl implements UserService {
    private static final int DETAIL_STUDENTS_LIMIT = 50;
    private static final int DETAIL_ATTEMPTS_LIMIT = 30;

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserVisitSessionRepository visitSessionRepository;
    private final TeacherClassRepository teacherClassRepository;
    private final StudentTeacherAssignmentRepository assignmentRepository;
    private final QuestionRepository questionRepository;
    private final ExamMatrixRepository examMatrixRepository;
    private final ExamPaperRepository examPaperRepository;
    private final QuestionImportRequestRepository questionImportRequestRepository;
    private final StudentExamAttemptRepository studentExamAttemptRepository;
    private final StudentNameWarningRepository studentNameWarningRepository;
    private final StudentFeedbackRepository studentFeedbackRepository;
    private final StudentFeedbackRecipientRepository studentFeedbackRecipientRepository;
    private final ScoreScaleService scoreScaleService;

    @Override
    public PageResponse<UserResponse> getAllUsers(
        String search,
        String role,
        UserStatus status,
        Integer page,
        Integer size
    ) {
        int safePage = page == null || page < 0 ? 0 : page;

        int safeSize = size == null || size < 1 ? 10 : size;

        if (safeSize > 100) {
            safeSize = 100;
        }

        String normalizedSearch = com.exammatrix.backend.util.SqlSanitizer.escapeLike(normalizeFilter(search));

        String normalizedRole = normalizeFilter(role);

        Pageable pageable = PageRequest.of(
            safePage,
            safeSize,
            Sort.by(
                Sort.Order.desc("createdAt")
            )
        );

        Page<User> userPage = userRepository.searchUsers(
            normalizedSearch,
            normalizedRole,
            status,
            pageable
        );

        List<UserResponse> responses = new ArrayList<>();

        for (User user : userPage.getContent()) {
            responses.add(convertToResponse(user));
        }

        return new PageResponse<>(
            responses,
            userPage.getNumber(),
            userPage.getSize(),
            userPage.getTotalElements(),
            userPage.getTotalPages()
        );
    }

    @Override
    public UserResponse getUserById(UUID id) {
        User user = findUserById(id);

        return convertToResponse(user);
    }

    @Override
    public UserDetailResponse getUserDetailById(UUID id) {
        User user = findUserById(id);
        UUID userId = user.getId();
        boolean googleLinked = StringUtils.hasText(user.getGoogleSubject());
        String roleName = RolePolicy.normalize(user);

        List<UserVisitSession> recentSessions = visitSessionRepository.findTop10ByUser_IdOrderByLastActivityAtDesc(userId);
        UserVisitSession latestSession = recentSessions.isEmpty() ? null : recentSessions.get(0);

        UserDetailResponse.TeacherClassInfo teacherClassInfo = teacherClassRepository.findByTeacher_Id(userId)
                .map(this::buildTeacherClassInfo)
                .orElse(null);

        List<StudentNameWarning> warnings = studentNameWarningRepository.findByStudent_IdOrderByCreatedAtDesc(userId);
        List<StudentFeedback> feedbacks = studentFeedbackRepository.findByStudent_IdOrderByCreatedAtDesc(userId);

        return UserDetailResponse.builder()
                .id(userId)
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .roleId(user.getRole() != null ? user.getRole().getId() : null)
                .role(roleName)
                .status(user.getStatus())
                .authMethod(googleLinked ? "GOOGLE" : "PASSWORD")
                .authMethodLabel(googleLinked ? "Đăng nhập bằng Google" : "Tên đăng nhập & Mật khẩu")
                .googleLinked(googleLinked)
                .googleSubject(googleLinked ? user.getGoogleSubject() : null)
                .passwordLoginEnabled(!googleLinked)
                .sessionVersion(user.sessionVersionClaim())
                .sessionRotated(user.getSessionVersion() != null)
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .totalVisitSessions(visitSessionRepository.countByUser_Id(userId))
                .lastActivityAt(latestSession != null ? latestSession.getLastActivityAt() : null)
                .lastVisitStartedAt(latestSession != null ? latestSession.getStartedAt() : null)
                .teacherClass(teacherClassInfo)
                .activitySummary(buildActivitySummary(userId, warnings, feedbacks.size()))
                .recentVisitSessions(mapVisitSessions(recentSessions))
                .classAssignments(mapClassAssignments(userId))
                .managedStudents(mapManagedStudents(userId))
                .examAttempts(mapExamAttempts(userId))
                .nameWarnings(mapNameWarnings(warnings))
                .feedbacks(mapFeedbacks(feedbacks))
                .build();
    }

    @Override
    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        String username = request
            .getUsername()
            .trim()
            .toLowerCase(Locale.ROOT);

        String email = request
            .getEmail()
            .trim()
            .toLowerCase(Locale.ROOT);

        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Tên đăng nhập đã tồn tại"
            );
        }

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Email đã tồn tại"
            );
        }

        String targetRoleName = StringUtils.hasText(request.getRole())
                ? RolePolicy.normalize(request.getRole())
                : RolePolicy.TEACHER;

        if (RolePolicy.isSuperAdmin(targetRoleName) && isCallerRestrictedToUserAdmin()) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Bạn không có quyền tạo tài khoản Admin tổng"
            );
        }

        Role assignedRole = findRoleByName(targetRoleName);

        User user = new User();

        user.setUsername(username);
        user.setEmail(email);
        user.setFullName(request.getFullName().trim());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(assignedRole);
        user.setStatus(UserStatus.ACTIVE);

        User savedUser = userRepository.save(user);

        return convertToResponse(savedUser);
    }

    @Override
    @Transactional
    public UserResponse updateUserById(UUID id, UpdateUserRequest request) {
        User user = findUserForUpdate(id);
        enforceTargetEditableByCaller(user);

        String email = request
            .getEmail()
            .trim()
            .toLowerCase(Locale.ROOT);

        boolean emailExisted = userRepository.existsByEmailIgnoreCaseAndIdNot(email, id);

        if (emailExisted) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Email đã được sử dụng"
            );
        }

        user.setFullName(request.getFullName().trim());

        user.setEmail(email);

        if (request.getRole() != null && !request.getRole().isBlank()) {
            String normalizedTargetRole = RolePolicy.normalize(request.getRole());
            if (RolePolicy.isSuperAdmin(normalizedTargetRole) && isCallerRestrictedToUserAdmin()) {
                throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không có quyền gán vai trò Admin tổng"
                );
            }
            Role role = findRoleByName(normalizedTargetRole);
            if (!role.getId().equals(user.getRole().getId())) {
                if (user.getGoogleSubject() != null) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Không thể đổi vai trò của tài khoản đăng nhập bằng Google");
                }
                user.setRole(role);
                user.invalidateSessions();
            }
        }

        User savedUser = userRepository.save(user);

        return convertToResponse(savedUser);
    }

    @Override
    @Transactional
    public UserResponse updateUserStatus(UUID id, UpdateUserStatusRequest request) {
        User user = findUserForUpdate(id);
        enforceTargetEditableByCaller(user);

        if (user.getStatus() != request.getStatus()) {
            user.setStatus(request.getStatus());
            user.invalidateSessions();
        }

        User savedUser = userRepository.save(user);

        return convertToResponse(savedUser);
    }

    private User findUserById(UUID id) {
        Optional<User> result = userRepository.findById(id);

        if (result.isEmpty()) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Không tìm thấy người dùng có id " + id
            );
        }

        return result.get();
    }

    private User findUserForUpdate(UUID id) {
        return userRepository.findByIdForUpdate(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng có id " + id));
    }

    private Role findRoleByName(String roleName) {
        Optional<Role> result = roleRepository.findByNameIgnoreCase(roleName);

        if (result.isEmpty()) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Không tìm thấy vai trò " + roleName
            );
        }

        return result.get();
    }

    private UserResponse convertToResponse(User user) {
        return UserResponse.from(user);
    }

    private UserDetailResponse.TeacherClassInfo buildTeacherClassInfo(TeacherClass teacherClass) {
        ClassJoinMode mode = teacherClass.effectiveJoinMode();
        boolean hasJoinPassword = mode == ClassJoinMode.REQUEST_WITH_PASSWORD
                && StringUtils.hasText(teacherClass.getJoinPassword())
                && !TeacherClass.JOIN_DISABLED.equals(teacherClass.getJoinPassword());

        return UserDetailResponse.TeacherClassInfo.builder()
                .id(teacherClass.getId())
                .name(teacherClass.getName())
                .classCode(teacherClass.getClassCode())
                .joinMode(mode)
                .hasJoinPassword(hasJoinPassword)
                .approvedStudentCount(assignmentRepository.countByTeacherClass_IdAndStatus(
                        teacherClass.getId(), StudentAssignmentStatus.APPROVED))
                .pendingStudentCount(assignmentRepository.countByTeacherClass_IdAndStatus(
                        teacherClass.getId(), StudentAssignmentStatus.PENDING))
                .createdAt(teacherClass.getCreatedAt())
                .updatedAt(teacherClass.getUpdatedAt())
                .build();
    }

    private UserDetailResponse.ActivitySummary buildActivitySummary(
            UUID userId,
            List<StudentNameWarning> receivedWarnings,
            long feedbacksSentCount
    ) {
        List<Object[]> completedScoreTuples = studentExamAttemptRepository
                .findScoreTuplesByStudentIdAndStatus(userId, AttemptStatus.COMPLETED);

        BigDecimal highestScoreOnTen = null;
        BigDecimal scoreSum = BigDecimal.ZERO;
        int scoredCount = 0;

        for (Object[] tuple : completedScoreTuples) {
            BigDecimal normalized = scoreScaleService.normalizeToTen(
                    (BigDecimal) tuple[0],
                    (BigDecimal) tuple[1],
                    (BigDecimal) tuple[2]
            );
            if (normalized != null) {
                if (highestScoreOnTen == null || normalized.compareTo(highestScoreOnTen) > 0) {
                    highestScoreOnTen = normalized;
                }
                scoreSum = scoreSum.add(normalized);
                scoredCount++;
            }
        }

        BigDecimal averageScoreOnTen = scoredCount > 0
                ? scoreSum.divide(BigDecimal.valueOf(scoredCount), 2, RoundingMode.HALF_UP)
                : null;

        long unreadWarnings = receivedWarnings.stream().filter(w -> !w.isRead()).count();

        return UserDetailResponse.ActivitySummary.builder()
                .questionsCreated(questionRepository.countByTeacher_Id(userId))
                .examMatricesCreated(examMatrixRepository.countByTeacher_Id(userId))
                .examPapersCreated(examPaperRepository.countByExamMatrix_Teacher_Id(userId))
                .questionImportsCount(questionImportRequestRepository.countByActor_Id(userId))
                .essaysGradedCount(studentExamAttemptRepository.countByGradedBy_Id(userId))
                .feedbacksReceivedCount(studentFeedbackRecipientRepository.countByTeacher_Id(userId))
                .nameWarningsSentCount(studentNameWarningRepository.countBySender_Id(userId))
                .examAttemptsTotal(studentExamAttemptRepository.countByStudent_Id(userId))
                .examAttemptsCompleted(studentExamAttemptRepository.countByStudent_IdAndStatus(userId, AttemptStatus.COMPLETED))
                .highestScoreOnTen(highestScoreOnTen)
                .averageScoreOnTen(averageScoreOnTen)
                .feedbacksSentCount(feedbacksSentCount)
                .nameWarningsReceivedCount(receivedWarnings.size())
                .unreadNameWarningsCount(unreadWarnings)
                .build();
    }

    private List<UserDetailResponse.VisitSessionItem> mapVisitSessions(List<UserVisitSession> sessions) {
        return sessions.stream()
                .map(s -> UserDetailResponse.VisitSessionItem.builder()
                        .id(s.getId())
                        .roleName(s.getRoleName())
                        .visitDate(s.getVisitDate())
                        .startedAt(s.getStartedAt())
                        .lastActivityAt(s.getLastActivityAt())
                        .build())
                .toList();
    }

    private List<UserDetailResponse.ClassAssignmentItem> mapClassAssignments(UUID studentId) {
        return assignmentRepository.findDetailedByStudentId(studentId).stream()
                .map(a -> UserDetailResponse.ClassAssignmentItem.builder()
                        .id(a.getId())
                        .teacherId(a.getTeacher() != null ? a.getTeacher().getId() : null)
                        .teacherName(a.getTeacher() != null ? a.getTeacher().getFullName() : null)
                        .teacherEmail(a.getTeacher() != null ? a.getTeacher().getEmail() : null)
                        .classId(a.getTeacherClass() != null ? a.getTeacherClass().getId() : null)
                        .className(a.getTeacherClass() != null ? a.getTeacherClass().getName() : null)
                        .classCode(a.getTeacherClass() != null ? a.getTeacherClass().getClassCode() : null)
                        .status(a.getStatus())
                        .requestedAt(a.getRequestedAt())
                        .reviewedAt(a.getReviewedAt())
                        .reviewedByName(a.getReviewedBy() != null ? a.getReviewedBy().getFullName() : null)
                        .decisionNote(a.getDecisionNote())
                        .build())
                .toList();
    }

    private List<UserDetailResponse.ClassStudentItem> mapManagedStudents(UUID teacherId) {
        Pageable pageable = PageRequest.of(0, DETAIL_STUDENTS_LIMIT, Sort.by(Sort.Order.desc("requestedAt")));
        return assignmentRepository.findByTeacher_Id(teacherId, pageable).getContent().stream()
                .map(a -> UserDetailResponse.ClassStudentItem.builder()
                        .assignmentId(a.getId())
                        .studentId(a.getStudent() != null ? a.getStudent().getId() : null)
                        .studentName(a.getStudent() != null ? a.getStudent().getFullName() : null)
                        .studentUsername(a.getStudent() != null ? a.getStudent().getUsername() : null)
                        .studentEmail(a.getStudent() != null ? a.getStudent().getEmail() : null)
                        .className(a.getTeacherClass() != null ? a.getTeacherClass().getName() : null)
                        .status(a.getStatus())
                        .requestedAt(a.getRequestedAt())
                        .reviewedAt(a.getReviewedAt())
                        .build())
                .toList();
    }

    private List<UserDetailResponse.ExamAttemptItem> mapExamAttempts(UUID studentId) {
        Page<StudentExamAttempt> page = studentExamAttemptRepository.findDetailedByStudentId(
                studentId,
                PageRequest.of(0, DETAIL_ATTEMPTS_LIMIT)
        );
        return page.getContent().stream()
                .map(this::toExamAttemptItem)
                .toList();
    }

    private UserDetailResponse.ExamAttemptItem toExamAttemptItem(StudentExamAttempt attempt) {
        var paper = attempt.getExamPaper();
        var matrix = paper != null ? paper.getExamMatrix() : null;
        var subject = matrix != null ? matrix.getSubject() : null;
        return UserDetailResponse.ExamAttemptItem.builder()
                .attemptId(attempt.getId())
                .paperId(paper != null ? paper.getId() : null)
                .paperTitle(matrix != null ? matrix.getTitle() : null)
                .examCode(paper != null ? paper.getExamCode() : null)
                .subjectName(subject != null ? subject.getName() : null)
                .examType(matrix != null ? matrix.getExamType() : null)
                .attemptNumber(attempt.effectiveAttemptNumber())
                .status(attempt.getStatus())
                .score(attempt.getScore())
                .maxScore(attempt.getMaxScore())
                .scoreOnTen(scoreScaleService.normalizeToTen(
                        attempt.getScore(), attempt.getMaxScore(), attempt.getScoreOnTen()))
                .className(attempt.getTeacherClass() != null ? attempt.getTeacherClass().getName() : null)
                .teacherName(attempt.getTeacher() != null ? attempt.getTeacher().getFullName() : null)
                .gradedByName(attempt.getGradedBy() != null ? attempt.getGradedBy().getFullName() : null)
                .startedAt(attempt.getStartedAt())
                .submittedAt(attempt.getSubmittedAt())
                .gradedAt(attempt.getGradedAt())
                .build();
    }

    private List<UserDetailResponse.NameWarningItem> mapNameWarnings(List<StudentNameWarning> warnings) {
        return warnings.stream()
                .map(w -> UserDetailResponse.NameWarningItem.builder()
                        .id(w.getId())
                        .senderId(w.getSender() != null ? w.getSender().getId() : null)
                        .senderName(w.getSenderName())
                        .reason(w.getReason())
                        .read(w.isRead())
                        .createdAt(w.getCreatedAt())
                        .build())
                .toList();
    }

    private List<UserDetailResponse.FeedbackItem> mapFeedbacks(List<StudentFeedback> feedbacks) {
        return feedbacks.stream()
                .map(f -> UserDetailResponse.FeedbackItem.builder()
                        .id(f.getId())
                        .category(f.getCategory())
                        .title(f.getTitle())
                        .content(f.getContent())
                        .readByAdmin(f.isReadByAdmin())
                        .recipientTeacherNames(f.getRecipients().stream()
                                .map(r -> r.getTeacher() != null ? r.getTeacher().getFullName() : null)
                                .filter(Objects::nonNull)
                                .toList())
                        .createdAt(f.getCreatedAt())
                        .build())
                .toList();
    }

    private String normalizeFilter(String value) {
        if (value == null) {
            return null;
        }

        String normalized = value.trim();

        if (normalized.isEmpty()) {
            return null;
        }

        return normalized;
    }

    private void enforceTargetEditableByCaller(User target) {
        if (RolePolicy.isSuperAdmin(target) && isCallerRestrictedToUserAdmin()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không có quyền chỉnh sửa tài khoản Admin tổng"
            );
        }
    }

    private boolean isCallerRestrictedToUserAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            return false;
        }
        boolean hasUserAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_USER_ADMIN".equalsIgnoreCase(a.getAuthority()));
        boolean hasSuperAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equalsIgnoreCase(a.getAuthority()));
        return hasUserAdmin && !hasSuperAdmin;
    }
}
