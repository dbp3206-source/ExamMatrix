package com.exammatrix.backend.dto.response;

import com.exammatrix.backend.entity.enums.AttemptStatus;
import com.exammatrix.backend.entity.enums.ClassJoinMode;
import com.exammatrix.backend.entity.enums.ExamType;
import com.exammatrix.backend.entity.enums.FeedbackCategory;
import com.exammatrix.backend.entity.enums.StudentAssignmentStatus;
import com.exammatrix.backend.entity.enums.UserStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserDetailResponse {
    private UUID id;
    private String username;
    private String email;
    private String fullName;
    private Integer roleId;
    private String role;
    private UserStatus status;
    private String authMethod;
    private String authMethodLabel;
    private boolean googleLinked;
    private String googleSubject;
    private boolean passwordLoginEnabled;
    private String sessionVersion;
    private boolean sessionRotated;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private long totalVisitSessions;
    private LocalDateTime lastActivityAt;
    private LocalDateTime lastVisitStartedAt;

    private TeacherClassInfo teacherClass;
    private ActivitySummary activitySummary;
    private List<VisitSessionItem> recentVisitSessions;
    private List<ClassAssignmentItem> classAssignments;
    private List<ClassStudentItem> managedStudents;
    private List<ExamAttemptItem> examAttempts;
    private List<NameWarningItem> nameWarnings;
    private List<FeedbackItem> feedbacks;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TeacherClassInfo {
        private UUID id;
        private String name;
        private String classCode;
        private ClassJoinMode joinMode;
        private boolean hasJoinPassword;
        private long approvedStudentCount;
        private long pendingStudentCount;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ActivitySummary {
        private long questionsCreated;
        private long examMatricesCreated;
        private long examPapersCreated;
        private long questionImportsCount;
        private long essaysGradedCount;
        private long feedbacksReceivedCount;
        private long nameWarningsSentCount;
        private long examAttemptsTotal;
        private long examAttemptsCompleted;
        private BigDecimal highestScoreOnTen;
        private BigDecimal averageScoreOnTen;
        private long feedbacksSentCount;
        private long nameWarningsReceivedCount;
        private long unreadNameWarningsCount;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class VisitSessionItem {
        private UUID id;
        private String roleName;
        private LocalDate visitDate;
        private LocalDateTime startedAt;
        private LocalDateTime lastActivityAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ClassAssignmentItem {
        private UUID id;
        private UUID teacherId;
        private String teacherName;
        private String teacherEmail;
        private UUID classId;
        private String className;
        private String classCode;
        private StudentAssignmentStatus status;
        private LocalDateTime requestedAt;
        private LocalDateTime reviewedAt;
        private String reviewedByName;
        private String decisionNote;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ClassStudentItem {
        private UUID assignmentId;
        private UUID studentId;
        private String studentName;
        private String studentUsername;
        private String studentEmail;
        private String className;
        private StudentAssignmentStatus status;
        private LocalDateTime requestedAt;
        private LocalDateTime reviewedAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ExamAttemptItem {
        private UUID attemptId;
        private UUID paperId;
        private String paperTitle;
        private String examCode;
        private String subjectName;
        private ExamType examType;
        private int attemptNumber;
        private AttemptStatus status;
        private BigDecimal score;
        private BigDecimal maxScore;
        private BigDecimal scoreOnTen;
        private String className;
        private String teacherName;
        private String gradedByName;
        private LocalDateTime startedAt;
        private LocalDateTime submittedAt;
        private LocalDateTime gradedAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class NameWarningItem {
        private UUID id;
        private UUID senderId;
        private String senderName;
        private String reason;
        private boolean read;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class FeedbackItem {
        private UUID id;
        private FeedbackCategory category;
        private String title;
        private String content;
        private boolean readByAdmin;
        private List<String> recipientTeacherNames;
        private LocalDateTime createdAt;
    }
}
