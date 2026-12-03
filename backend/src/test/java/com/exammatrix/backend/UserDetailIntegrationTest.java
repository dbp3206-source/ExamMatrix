package com.exammatrix.backend;

import com.exammatrix.backend.entity.*;
import com.exammatrix.backend.entity.enums.*;
import com.exammatrix.backend.repository.*;
import com.exammatrix.backend.security.JwtService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class UserDetailIntegrationTest {

    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private SubjectRepository subjectRepository;
    @Autowired private ChapterRepository chapterRepository;
    @Autowired private QuestionRepository questionRepository;
    @Autowired private AnswerRepository answerRepository;
    @Autowired private ExamMatrixRepository examMatrixRepository;
    @Autowired private ExamPaperRepository examPaperRepository;
    @Autowired private PaperQuestionRepository paperQuestionRepository;
    @Autowired private TeacherClassRepository teacherClassRepository;
    @Autowired private StudentTeacherAssignmentRepository assignmentRepository;
    @Autowired private StudentExamAttemptRepository attemptRepository;
    @Autowired private StudentAttemptAnswerRepository attemptAnswerRepository;
    @Autowired private StudentFeedbackRecipientRepository feedbackRecipientRepository;
    @Autowired private StudentFeedbackRepository feedbackRepository;
    @Autowired private StudentNameWarningRepository nameWarningRepository;
    @Autowired private StudentRegistrationOtpRepository otpRepository;
    @Autowired private UserVisitSessionRepository visitSessionRepository;
    @Autowired private QuestionImportRequestRepository importRequestRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;
    @Autowired private WebApplicationContext wac;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter springSecurityFilterChain;

    private MockMvc mockMvc;

    private User superAdmin;
    private User contentAdmin;
    private User userAdmin;
    private User teacher;
    private User googleStudent;
    private User passwordStudent;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(wac)
                .addFilters(springSecurityFilterChain)
                .build();
        cleanDatabase();

        Role adminRole = roleRepository.save(Role.builder().name("ADMIN").build());
        Role contentAdminRole = roleRepository.save(Role.builder().name("CONTENT_ADMIN").build());
        Role userAdminRole = roleRepository.save(Role.builder().name("USER_ADMIN").build());
        Role teacherRole = roleRepository.save(Role.builder().name("TEACHER").build());
        Role studentRole = roleRepository.save(Role.builder().name("STUDENT").build());

        superAdmin = userRepository.save(User.builder()
                .username("detail_admin").email("detail.admin@test.com").fullName("Admin Chi Tiết")
                .password(passwordEncoder.encode("SecretAdmin123!")).role(adminRole).status(UserStatus.ACTIVE).build());
        contentAdmin = userRepository.save(User.builder()
                .username("detail_cadmin").email("detail.cadmin@test.com").fullName("Content Admin")
                .password(passwordEncoder.encode("SecretCAdmin123!")).role(contentAdminRole).status(UserStatus.ACTIVE).build());
        userAdmin = userRepository.save(User.builder()
                .username("detail_uadmin").email("detail.uadmin@test.com").fullName("User Admin")
                .password(passwordEncoder.encode("SecretUAdmin123!")).role(userAdminRole).status(UserStatus.ACTIVE).build());
        teacher = userRepository.save(User.builder()
                .username("detail_teacher").email("detail.teacher@test.com").fullName("Giáo Viên Chi Tiết")
                .password(passwordEncoder.encode("SecretTeacher123!")).role(teacherRole).status(UserStatus.ACTIVE).build());
        googleStudent = userRepository.save(User.builder()
                .username("detail_gstudent").email("detail.gstudent@test.com").fullName("Học Sinh Google")
                .password(passwordEncoder.encode("UnusedRandomSecret123!"))
                .googleSubject("google-oauth-sub-123456789")
                .sessionVersion(UUID.randomUUID())
                .role(studentRole).status(UserStatus.ACTIVE).build());
        passwordStudent = userRepository.save(User.builder()
                .username("detail_pstudent").email("detail.pstudent@test.com").fullName("Học Sinh Mật Khẩu")
                .password(passwordEncoder.encode("SecretStudent123!"))
                .role(studentRole).status(UserStatus.LOCKED).build());

        Subject subj = subjectRepository.save(Subject.builder().code("DET01").name("Toán Chi Tiết").build());
        Chapter ch = chapterRepository.save(Chapter.builder().subject(subj).name("Chương 1").orderIndex(1).build());
        questionRepository.save(Question.builder()
                .chapter(ch).teacher(teacher).content("1 + 1 = ?")
                .difficulty(Difficulty.EASY).type(QuestionType.SINGLE_CHOICE).examType(ExamType.OBJECTIVE).build());

        ExamMatrix matrix = examMatrixRepository.save(ExamMatrix.builder()
                .teacher(teacher).subject(subj).title("Đề kiểm tra giữa kỳ")
                .duration(45).totalQuestions(1).examType(ExamType.OBJECTIVE).build());
        ExamPaper paper = examPaperRepository.save(ExamPaper.builder()
                .examMatrix(matrix).examCode("DET-M01")
                .accessType(ExamAccessType.PRIVATE).isPublished(true).build());

        TeacherClass teacherClass = teacherClassRepository.save(TeacherClass.builder()
                .teacher(teacher).name("Lớp 12A1").classCode("CLS12A1")
                .joinPassword(passwordEncoder.encode("ClassSecret999!"))
                .joinMode(ClassJoinMode.REQUEST_WITH_PASSWORD).build());

        assignmentRepository.save(StudentTeacherAssignment.builder()
                .student(googleStudent).teacher(teacher).teacherClass(teacherClass)
                .status(StudentAssignmentStatus.APPROVED).reviewedAt(LocalDateTime.now()).reviewedBy(teacher)
                .decisionNote("Đã duyệt vào lớp").build());

        attemptRepository.save(StudentExamAttempt.builder()
                .student(googleStudent).examPaper(paper).teacher(teacher).teacherClass(teacherClass)
                .status(AttemptStatus.COMPLETED).score(BigDecimal.valueOf(9.5)).maxScore(BigDecimal.TEN)
                .scoreOnTen(BigDecimal.valueOf(9.5)).gradedBy(teacher).attemptNumber(1)
                .submittedAt(LocalDateTime.now()).gradedAt(LocalDateTime.now()).build());

        nameWarningRepository.save(StudentNameWarning.builder()
                .student(googleStudent).sender(userAdmin).senderName(userAdmin.getFullName())
                .reason("Vui lòng bổ sung tên đệm").read(false).build());

        StudentFeedback feedback = feedbackRepository.save(StudentFeedback.builder()
                .student(googleStudent).category(FeedbackCategory.EXAM_REQUEST)
                .title("Thêm đề ôn tập").content("Em muốn có thêm đề luyện tập chương 1")
                .readByAdmin(false).build());
        feedbackRecipientRepository.save(StudentFeedbackRecipient.builder()
                .feedback(feedback).teacher(teacher).teacherClass(teacherClass).className(teacherClass.getName())
                .read(false).build());

        visitSessionRepository.save(UserVisitSession.builder()
                .user(googleStudent).roleName("STUDENT").visitDate(LocalDate.now())
                .startedAt(LocalDateTime.now().minusMinutes(10)).lastActivityAt(LocalDateTime.now()).build());
    }

    @AfterEach
    void tearDown() {
        cleanDatabase();
    }

    private void cleanDatabase() {
        nameWarningRepository.deleteAll();
        otpRepository.deleteAll();
        feedbackRecipientRepository.deleteAll();
        feedbackRepository.deleteAll();
        visitSessionRepository.deleteAll();
        importRequestRepository.deleteAll();
        attemptAnswerRepository.deleteAll();
        attemptRepository.deleteAll();
        assignmentRepository.deleteAll();
        paperQuestionRepository.deleteAll();
        examPaperRepository.deleteAll();
        examMatrixRepository.deleteAll();
        answerRepository.deleteAll();
        questionRepository.deleteAll();
        teacherClassRepository.deleteAll();
        userRepository.deleteAll();
        roleRepository.deleteAll();
        chapterRepository.deleteAll();
        subjectRepository.deleteAll();
    }

    private String bearer(User user) {
        return "Bearer " + jwtService.generateToken(user);
    }

    @Test
    @DisplayName("Admin views complete Google student detail with authMethod and without leaking password")
    void testAdminViewsGoogleStudentDetailWithoutPassword() throws Exception {
        MvcResult result = mockMvc.perform(get("/users/" + googleStudent.getId() + "/detail")
                .header(HttpHeaders.AUTHORIZATION, bearer(superAdmin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(googleStudent.getId().toString()))
                .andExpect(jsonPath("$.username").value("detail_gstudent"))
                .andExpect(jsonPath("$.email").value("detail.gstudent@test.com"))
                .andExpect(jsonPath("$.fullName").value("Học Sinh Google"))
                .andExpect(jsonPath("$.role").value("STUDENT"))
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.authMethod").value("GOOGLE"))
                .andExpect(jsonPath("$.authMethodLabel").value("Đăng nhập bằng Google"))
                .andExpect(jsonPath("$.googleLinked").value(true))
                .andExpect(jsonPath("$.googleSubject").value("google-oauth-sub-123456789"))
                .andExpect(jsonPath("$.passwordLoginEnabled").value(false))
                .andExpect(jsonPath("$.sessionRotated").value(true))
                .andExpect(jsonPath("$.sessionVersion").value(googleStudent.sessionVersionClaim()))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.totalVisitSessions").value(1))
                .andExpect(jsonPath("$.recentVisitSessions", hasSize(1)))
                .andExpect(jsonPath("$.classAssignments", hasSize(1)))
                .andExpect(jsonPath("$.classAssignments[0].classCode").value("CLS12A1"))
                .andExpect(jsonPath("$.classAssignments[0].reviewedByName").value("Giáo Viên Chi Tiết"))
                .andExpect(jsonPath("$.examAttempts", hasSize(1)))
                .andExpect(jsonPath("$.examAttempts[0].examCode").value("DET-M01"))
                .andExpect(jsonPath("$.examAttempts[0].scoreOnTen").value(9.5))
                .andExpect(jsonPath("$.nameWarnings", hasSize(1)))
                .andExpect(jsonPath("$.nameWarnings[0].reason").value("Vui lòng bổ sung tên đệm"))
                .andExpect(jsonPath("$.feedbacks", hasSize(1)))
                .andExpect(jsonPath("$.feedbacks[0].recipientTeacherNames[0]").value("Giáo Viên Chi Tiết"))
                .andExpect(jsonPath("$.activitySummary.examAttemptsTotal").value(1))
                .andExpect(jsonPath("$.activitySummary.examAttemptsCompleted").value(1))
                .andExpect(jsonPath("$.activitySummary.highestScoreOnTen").value(9.5))
                .andExpect(jsonPath("$.activitySummary.unreadNameWarningsCount").value(1))
                .andReturn();

        String body = result.getResponse().getContentAsString();
        assertFalse(body.contains(googleStudent.getPassword()), "BCrypt password hash must never appear in response");
        assertFalse(body.contains("$2a$") || body.contains("$2b$"), "No BCrypt hash may appear in response");
    }

    @Test
    @DisplayName("USER_ADMIN views password teacher detail with classroom, managed students, and without joinPassword")
    void testUserAdminViewsTeacherDetailWithoutJoinPassword() throws Exception {
        MvcResult result = mockMvc.perform(get("/users/" + teacher.getId() + "/detail")
                .header(HttpHeaders.AUTHORIZATION, bearer(userAdmin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authMethod").value("PASSWORD"))
                .andExpect(jsonPath("$.authMethodLabel").value("Tên đăng nhập & Mật khẩu"))
                .andExpect(jsonPath("$.googleLinked").value(false))
                .andExpect(jsonPath("$.googleSubject").value(nullValue()))
                .andExpect(jsonPath("$.passwordLoginEnabled").value(true))
                .andExpect(jsonPath("$.sessionRotated").value(false))
                .andExpect(jsonPath("$.sessionVersion").value("0"))
                .andExpect(jsonPath("$.teacherClass.name").value("Lớp 12A1"))
                .andExpect(jsonPath("$.teacherClass.classCode").value("CLS12A1"))
                .andExpect(jsonPath("$.teacherClass.hasJoinPassword").value(true))
                .andExpect(jsonPath("$.teacherClass.approvedStudentCount").value(1))
                .andExpect(jsonPath("$.teacherClass.joinPassword").doesNotExist())
                .andExpect(jsonPath("$.managedStudents", hasSize(1)))
                .andExpect(jsonPath("$.managedStudents[0].studentUsername").value("detail_gstudent"))
                .andExpect(jsonPath("$.activitySummary.questionsCreated").value(1))
                .andExpect(jsonPath("$.activitySummary.examMatricesCreated").value(1))
                .andExpect(jsonPath("$.activitySummary.examPapersCreated").value(1))
                .andExpect(jsonPath("$.activitySummary.essaysGradedCount").value(1))
                .andExpect(jsonPath("$.activitySummary.feedbacksReceivedCount").value(1))
                .andReturn();

        String body = result.getResponse().getContentAsString();
        assertFalse(body.contains(teacher.getPassword()), "Teacher password hash must never appear");
        assertFalse(body.contains("$2a$") || body.contains("$2b$"), "Class joinPassword BCrypt hash must never appear");
    }

    @Test
    @DisplayName("User list includes authMethod, non-managers receive 403, and unknown user returns 404")
    void testRbacAndListAuthMethodAndNotFound() throws Exception {
        mockMvc.perform(get("/users?search=detail.gstudent@test.com")
                .header(HttpHeaders.AUTHORIZATION, bearer(superAdmin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].authMethod").value("GOOGLE"))
                .andExpect(jsonPath("$.content[0].googleLinked").value(true));

        mockMvc.perform(get("/users/" + passwordStudent.getId() + "/detail")
                .header(HttpHeaders.AUTHORIZATION, bearer(superAdmin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("LOCKED"))
                .andExpect(jsonPath("$.authMethod").value("PASSWORD"));

        mockMvc.perform(get("/users/" + googleStudent.getId() + "/detail")
                .header(HttpHeaders.AUTHORIZATION, bearer(contentAdmin)))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/users/" + googleStudent.getId() + "/detail")
                .header(HttpHeaders.AUTHORIZATION, bearer(teacher)))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/users/" + googleStudent.getId() + "/detail")
                .header(HttpHeaders.AUTHORIZATION, bearer(googleStudent)))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/users/" + UUID.randomUUID() + "/detail")
                .header(HttpHeaders.AUTHORIZATION, bearer(superAdmin)))
                .andExpect(status().isNotFound());
    }
}
