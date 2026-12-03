import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  AlertTriangle,
  BookOpenCheck,
  Check,
  Copy,
  FileSpreadsheet,
  GraduationCap,
  History,
  KeyRound,
  Mail,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { api } from '@/api/service'
import {
  attemptStatusMeta,
  authMethodMeta,
  classJoinModeLabel,
  examTypeLabel,
  feedbackCategoryLabel,
  isAnyAdminRole,
  requestStatusMeta,
  roleLabel,
} from '@/constants'
import { formatDate, formatDateTime } from '@/utils'
import type { UserDetailResponse, UserListItem } from '@/types/domain'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EmptyState, ErrorState, LoadingState } from '@/components/common/StateFeedback'

export interface UserDetailDialogProps {
  userSummary: UserListItem
  onClose: () => void
}

function getInitials(fullName?: string | null) {
  const trimmed = fullName?.trim()
  if (!trimmed) return 'U'
  const parts = trimmed.split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function formatScoreOnTen(value?: number | null) {
  if (value == null || Number.isNaN(Number(value))) return '—'
  const num = Number(value)
  return Number.isInteger(num) ? `${num}/10` : `${num.toFixed(2).replace(/\.?0+$/, '')}/10`
}

function formatRawScore(score?: number | null, maxScore?: number | null) {
  if (score == null || maxScore == null) return null
  return `${Number(score)} / ${Number(maxScore)}`
}

function InfoField({ label, value, mono = false }: { label: string; value: ReactNode; mono?: boolean }) {
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2.5">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-1 text-sm font-medium text-slate-900 break-all ${mono ? 'font-mono text-xs' : ''}`}>
        {value ?? '—'}
      </div>
    </div>
  )
}

function MetricTile({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white px-3.5 py-3 shadow-2xs">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-slate-500">{sub}</div>}
    </div>
  )
}

export default function UserDetailDialog({ userSummary, onClose }: UserDetailDialogProps) {
  const [activeTab, setActiveTab] = useState('overview')
  const [copiedId, setCopiedId] = useState(false)

  const detailQuery = useQuery<UserDetailResponse>({
    queryKey: ['user-detail', userSummary.id],
    queryFn: () => api.getUserDetail(userSummary.id),
  })

  const detail = detailQuery.data
  const displayRole = detail?.role || userSummary.role
  const displayStatus = detail?.status || userSummary.status
  const authMeta = authMethodMeta(detail?.authMethod || userSummary.authMethod)
  const roleVariant = isAnyAdminRole(displayRole) ? 'amber' : displayRole === 'TEACHER' ? 'indigo' : 'teal'

  const handleCopyId = async () => {
    const targetId = detail?.id || userSummary.id
    try {
      await navigator.clipboard.writeText(String(targetId))
      setCopiedId(true)
      window.setTimeout(() => setCopiedId(false), 1800)
    } catch {
      setCopiedId(false)
    }
  }

  const classRelationCount =
    (detail?.classAssignments.length ?? 0) + (detail?.managedStudents.length ?? 0) + (detail?.teacherClass ? 1 : 0)
  const sessionsAndNoticeCount =
    (detail?.recentVisitSessions.length ?? 0) + (detail?.nameWarnings.length ?? 0) + (detail?.feedbacks.length ?? 0)

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent wide className="max-w-4xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <DialogTitle>Chi tiết tài khoản người dùng</DialogTitle>
              <p className="mt-1 text-xs text-slate-500">
                Toàn bộ thông tin định danh, phương thức đăng nhập, phiên truy cập và dữ liệu hoạt động (trừ mật khẩu).
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={detailQuery.isFetching}
              onClick={() => detailQuery.refetch()}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${detailQuery.isFetching ? 'animate-spin' : ''}`} />
              Làm mới
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/90 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-extrabold text-white shadow-xs">
                {getInitials(detail?.fullName || userSummary.fullName)}
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-base font-bold text-slate-900">
                    {detail?.fullName || userSummary.fullName}
                  </span>
                  <Badge variant={roleVariant}>{roleLabel(displayRole)}</Badge>
                  <Badge variant={displayStatus === 'ACTIVE' ? 'success' : 'danger'}>
                    {displayStatus === 'ACTIVE' ? 'Đang hoạt động' : 'Đã khóa'}
                  </Badge>
                  <Badge variant={authMeta.variant}>{authMeta.label}</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                  <span className="font-mono font-semibold text-slate-800">@{detail?.username || userSummary.username}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    {detail?.email || userSummary.email}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyId}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              title="Sao chép UUID người dùng"
            >
              {copiedId ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-400" />}
              <span>{copiedId ? 'Đã chép ID' : `ID: ${String(detail?.id || userSummary.id).slice(0, 8)}…`}</span>
            </button>
          </div>

          {detailQuery.isLoading ? (
            <LoadingState label="Đang tải đầy đủ hồ sơ người dùng..." />
          ) : detailQuery.isError ? (
            <ErrorState error={detailQuery.error} onRetry={detailQuery.refetch} />
          ) : detail ? (
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="w-full justify-start">
                <TabsTrigger value="overview">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Hồ sơ &amp; Xác thực
                </TabsTrigger>
                <TabsTrigger value="classes">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Lớp học &amp; Quan hệ ({classRelationCount})
                </TabsTrigger>
                <TabsTrigger value="exams">
                  <BookOpenCheck className="h-3.5 w-3.5" />
                  Lịch sử thi ({detail.examAttempts.length})
                </TabsTrigger>
                <TabsTrigger value="sessions">
                  <History className="h-3.5 w-3.5" />
                  Phiên &amp; Thông báo ({sessionsAndNoticeCount})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4">
                <Alert variant="info">
                  <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
                  <AlertDescription className="text-xs">
                    Mật khẩu tài khoản (và mật khẩu tham gia lớp nếu có) được băm bảo mật một chiều và không hiển thị trong hệ thống quản trị.
                  </AlertDescription>
                </Alert>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Thông tin tài khoản &amp; Định danh</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <InfoField label="UUID người dùng" value={detail.id} mono />
                      <InfoField label="Tên đăng nhập" value={`@${detail.username}`} mono />
                      <InfoField label="Họ và tên" value={detail.fullName} />
                      <InfoField label="Email" value={detail.email} />
                      <InfoField
                        label="Vai trò"
                        value={`${roleLabel(detail.role)} (${detail.role}${detail.roleId != null ? ` #${detail.roleId}` : ''})`}
                      />
                      <InfoField
                        label="Trạng thái"
                        value={
                          <Badge variant={detail.status === 'ACTIVE' ? 'success' : 'danger'}>
                            {detail.status === 'ACTIVE' ? 'Đang hoạt động' : 'Đã khóa'}
                          </Badge>
                        }
                      />
                      <InfoField label="Ngày tạo tài khoản" value={formatDateTime(detail.createdAt)} />
                      <InfoField label="Cập nhật gần nhất" value={formatDateTime(detail.updatedAt)} />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Phương thức đăng nhập &amp; Phiên làm việc</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <InfoField
                        label="Phương thức đăng nhập"
                        value={
                          <Badge variant={authMeta.variant}>
                            {detail.authMethodLabel || authMeta.label}
                          </Badge>
                        }
                      />
                      <InfoField
                        label="Liên kết Google"
                        value={
                          <Badge variant={detail.googleLinked ? 'success' : 'neutral'}>
                            {detail.googleLinked ? 'Đã liên kết Google OAuth' : 'Không liên kết'}
                          </Badge>
                        }
                      />
                      <InfoField
                        label="Google Subject (sub)"
                        value={detail.googleSubject || '—'}
                        mono
                      />
                      <InfoField
                        label="Đăng nhập mật khẩu"
                        value={detail.passwordLoginEnabled ? 'Có (mật khẩu đã ẩn)' : 'Không (chỉ dùng Google)'}
                      />
                      <InfoField label="Mật khẩu" value="•••••••• (Đã ẩn & mã hóa BCrypt)" />
                      <InfoField
                        label="Phiên bản phiên (sessionVersion)"
                        value={
                          <div className="space-y-1">
                            <div className="font-mono text-xs">{detail.sessionVersion || '0'}</div>
                            <Badge variant={detail.sessionRotated ? 'info' : 'neutral'} className="text-[10px]">
                              {detail.sessionRotated ? 'Đã từng xoay/thu hồi phiên' : 'Chưa xoay phiên (mặc định)'}
                            </Badge>
                          </div>
                        }
                      />
                      <InfoField label="Tổng lượt phiên truy cập" value={detail.totalVisitSessions} />
                      <InfoField label="Hoạt động gần nhất" value={formatDateTime(detail.lastActivityAt)} />
                    </CardContent>
                  </Card>
                </div>

                {detail.teacherClass && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-sm">
                        <UserCheck className="h-4 w-4 text-indigo-600" />
                        Thông tin lớp học phụ trách
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                      <InfoField label="Tên lớp" value={detail.teacherClass.name} />
                      <InfoField label="Mã lớp" value={detail.teacherClass.classCode} mono />
                      <InfoField label="Chế độ tham gia" value={classJoinModeLabel(detail.teacherClass.joinMode)} />
                      <InfoField
                        label="Mật khẩu lớp"
                        value={detail.teacherClass.hasJoinPassword ? 'Đã thiết lập (ẩn)' : 'Không yêu cầu'}
                      />
                      <InfoField label="Học sinh đã duyệt" value={detail.teacherClass.approvedStudentCount} />
                      <InfoField label="Đang chờ duyệt" value={detail.teacherClass.pendingStudentCount} />
                      <InfoField label="Ngày tạo lớp" value={formatDate(detail.teacherClass.createdAt)} />
                      <InfoField label="Cập nhật lớp" value={formatDate(detail.teacherClass.updatedAt)} />
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Activity className="h-4 w-4 text-indigo-600" />
                      Thống kê hoạt động trên hệ thống
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    <MetricTile label="Câu hỏi đã tạo" value={detail.activitySummary.questionsCreated} />
                    <MetricTile label="Ma trận đã tạo" value={detail.activitySummary.examMatricesCreated} />
                    <MetricTile label="Đề thi đã sinh" value={detail.activitySummary.examPapersCreated} />
                    <MetricTile label="Lượt import câu hỏi" value={detail.activitySummary.questionImportsCount} />
                    <MetricTile label="Tự luận đã chấm" value={detail.activitySummary.essaysGradedCount} />
                    <MetricTile label="Góp ý đã nhận" value={detail.activitySummary.feedbacksReceivedCount} />
                    <MetricTile label="Cảnh báo tên đã gửi" value={detail.activitySummary.nameWarningsSentCount} />
                    <MetricTile
                      label="Lượt thi đã làm"
                      value={detail.activitySummary.examAttemptsTotal}
                      sub={`${detail.activitySummary.examAttemptsCompleted} hoàn thành`}
                    />
                    <MetricTile
                      label="Điểm cao nhất"
                      value={formatScoreOnTen(detail.activitySummary.highestScoreOnTen)}
                    />
                    <MetricTile
                      label="Điểm trung bình"
                      value={formatScoreOnTen(detail.activitySummary.averageScoreOnTen)}
                    />
                    <MetricTile label="Góp ý đã gửi" value={detail.activitySummary.feedbacksSentCount} />
                    <MetricTile
                      label="Cảnh báo tên nhận"
                      value={detail.activitySummary.nameWarningsReceivedCount}
                      sub={
                        detail.activitySummary.unreadNameWarningsCount > 0
                          ? `${detail.activitySummary.unreadNameWarningsCount} chưa đọc`
                          : 'Đã đọc hết'
                      }
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="classes" className="space-y-4">
                {detail.teacherClass && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">
                        Lớp phụ trách: {detail.teacherClass.name} ({detail.teacherClass.classCode})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex flex-wrap gap-2 text-xs">
                        <Badge variant="indigo">{classJoinModeLabel(detail.teacherClass.joinMode)}</Badge>
                        <Badge variant="success">{detail.teacherClass.approvedStudentCount} đã duyệt</Badge>
                        <Badge variant="warning">{detail.teacherClass.pendingStudentCount} chờ duyệt</Badge>
                      </div>
                      {detail.managedStudents.length === 0 ? (
                        <EmptyState
                          title="Chưa có học sinh nào trong lớp"
                          description="Giáo viên này chưa có yêu cầu hoặc thành viên lớp nào."
                        />
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Học sinh</TableHead>
                              <TableHead>Tài khoản</TableHead>
                              <TableHead>Trạng thái</TableHead>
                              <TableHead>Yêu cầu lúc</TableHead>
                              <TableHead>Duyệt lúc</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {detail.managedStudents.map((item) => {
                              const statusMeta = requestStatusMeta(item.status)
                              return (
                                <TableRow key={item.assignmentId}>
                                  <TableCell>
                                    <div className="font-semibold text-slate-900">{item.studentName || '—'}</div>
                                    <div className="text-xs text-slate-500">{item.studentEmail || '—'}</div>
                                  </TableCell>
                                  <TableCell className="font-mono text-xs text-slate-700">
                                    @{item.studentUsername || '—'}
                                  </TableCell>
                                  <TableCell>
                                    <Badge variant={statusMeta.tone}>{statusMeta.label}</Badge>
                                  </TableCell>
                                  <TableCell className="text-xs tabular-nums text-slate-600">
                                    {formatDateTime(item.requestedAt)}
                                  </TableCell>
                                  <TableCell className="text-xs tabular-nums text-slate-600">
                                    {formatDateTime(item.reviewedAt)}
                                  </TableCell>
                                </TableRow>
                              )
                            })}
                          </TableBody>
                        </Table>
                      )}
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Lịch sử tham gia lớp học (vai trò Học sinh)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {detail.classAssignments.length === 0 ? (
                      <EmptyState
                        title="Chưa tham gia lớp học nào"
                        description="Tài khoản này chưa gửi yêu cầu hoặc tham gia lớp học nào."
                      />
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Lớp / Mã lớp</TableHead>
                            <TableHead>Giáo viên</TableHead>
                            <TableHead>Trạng thái</TableHead>
                            <TableHead>Thời gian</TableHead>
                            <TableHead>Ghi chú</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {detail.classAssignments.map((item) => {
                            const statusMeta = requestStatusMeta(item.status)
                            return (
                              <TableRow key={item.id}>
                                <TableCell>
                                  <div className="font-semibold text-slate-900">{item.className || 'Lớp riêng'}</div>
                                  <div className="font-mono text-xs text-slate-500">{item.classCode || '—'}</div>
                                </TableCell>
                                <TableCell>
                                  <div className="font-medium text-slate-900">{item.teacherName || '—'}</div>
                                  <div className="text-xs text-slate-500">{item.teacherEmail || '—'}</div>
                                </TableCell>
                                <TableCell>
                                  <Badge variant={statusMeta.tone}>{statusMeta.label}</Badge>
                                </TableCell>
                                <TableCell className="text-xs tabular-nums text-slate-600">
                                  <div>Yêu cầu: {formatDateTime(item.requestedAt)}</div>
                                  {item.reviewedAt && (
                                    <div>Duyệt: {formatDateTime(item.reviewedAt)}</div>
                                  )}
                                  {item.reviewedByName && (
                                    <div className="text-slate-500">Bởi: {item.reviewedByName}</div>
                                  )}
                                </TableCell>
                                <TableCell className="max-w-[220px] text-xs text-slate-600">
                                  {item.decisionNote || '—'}
                                </TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="exams" className="space-y-4">
                {detail.examAttempts.length === 0 ? (
                  <EmptyState
                    title="Chưa có lượt làm bài thi"
                    description="Tài khoản này chưa thực hiện bài kiểm tra nào trên hệ thống."
                  />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Đề thi / Môn</TableHead>
                        <TableHead>Loại</TableHead>
                        <TableHead>Lớp / GV</TableHead>
                        <TableHead>Trạng thái</TableHead>
                        <TableHead className="text-right">Điểm</TableHead>
                        <TableHead>Thời điểm</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {detail.examAttempts.map((item) => {
                        const statusMeta = attemptStatusMeta(item.status)
                        const rawText = formatRawScore(item.score, item.maxScore)
                        return (
                          <TableRow key={item.attemptId}>
                            <TableCell>
                              <div className="font-semibold text-slate-900">
                                {item.paperTitle || 'Đề thi'} (Lần {item.attemptNumber})
                              </div>
                              <div className="text-xs text-slate-500">
                                {item.subjectName || '—'} · Mã {item.examCode || '—'}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="neutral">{examTypeLabel(item.examType || 'OBJECTIVE')}</Badge>
                            </TableCell>
                            <TableCell className="text-xs text-slate-600">
                              <div className="font-medium text-slate-800">{item.className || 'Tự do / Công khai'}</div>
                              {item.teacherName && <div>GV: {item.teacherName}</div>}
                              {item.gradedByName && <div>Chấm: {item.gradedByName}</div>}
                            </TableCell>
                            <TableCell>
                              <Badge variant={statusMeta.tone}>{statusMeta.label}</Badge>
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              <div className="font-bold text-slate-900">{formatScoreOnTen(item.scoreOnTen)}</div>
                              {rawText && <div className="text-[11px] text-slate-500">({rawText})</div>}
                            </TableCell>
                            <TableCell className="text-xs tabular-nums text-slate-600">
                              <div>Bắt đầu: {formatDateTime(item.startedAt)}</div>
                              {item.submittedAt && <div>Nộp: {formatDateTime(item.submittedAt)}</div>}
                              {item.gradedAt && <div>Chấm: {formatDateTime(item.gradedAt)}</div>}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                )}
              </TabsContent>

              <TabsContent value="sessions" className="space-y-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <History className="h-4 w-4 text-indigo-600" />
                      Phiên truy cập gần nhất ({detail.totalVisitSessions} tổng lượt)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {detail.recentVisitSessions.length === 0 ? (
                      <EmptyState
                        title="Chưa ghi nhận phiên truy cập"
                        description="Hệ thống ghi nhận phiên truy cập tự động khi tài khoản Admin tổng, Giáo viên hoặc Học sinh hoạt động."
                      />
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Ngày truy cập</TableHead>
                            <TableHead>Vai trò ghi nhận</TableHead>
                            <TableHead>Bắt đầu phiên</TableHead>
                            <TableHead>Hoạt động cuối</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {detail.recentVisitSessions.map((session) => (
                            <TableRow key={session.id}>
                              <TableCell className="font-medium tabular-nums">{session.visitDate}</TableCell>
                              <TableCell>
                                <Badge variant="neutral">{roleLabel(session.roleName)}</Badge>
                              </TableCell>
                              <TableCell className="text-xs tabular-nums text-slate-600">
                                {formatDateTime(session.startedAt)}
                              </TableCell>
                              <TableCell className="text-xs tabular-nums text-slate-600">
                                {formatDateTime(session.lastActivityAt)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-sm">
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                        Cảnh báo đổi tên ({detail.nameWarnings.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {detail.nameWarnings.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                          Chưa có cảnh báo đổi tên nào tới tài khoản này.
                        </div>
                      ) : (
                        <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
                          {detail.nameWarnings.map((w) => (
                            <li key={w.id} className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-slate-800">Từ: {w.senderName}</span>
                                <div className="flex items-center gap-1.5">
                                  <Badge variant={w.read ? 'success' : 'warning'} className="text-[10px]">
                                    {w.read ? 'Đã đọc' : 'Chưa đọc'}
                                  </Badge>
                                  <span className="tabular-nums text-slate-500">{formatDateTime(w.createdAt)}</span>
                                </div>
                              </div>
                              <p className="mt-1.5 text-slate-700 leading-relaxed">{w.reason}</p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-sm">
                        <MessageSquare className="h-4 w-4 text-teal-600" />
                        Góp ý &amp; Đề xuất đã gửi ({detail.feedbacks.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {detail.feedbacks.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                          Tài khoản này chưa gửi góp ý hay đề xuất nào.
                        </div>
                      ) : (
                        <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
                          {detail.feedbacks.map((fb) => (
                            <li key={fb.id} className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <Badge variant="info" className="text-[10px]">
                                  {feedbackCategoryLabel(fb.category)}
                                </Badge>
                                <div className="flex items-center gap-1.5">
                                  <Badge variant={fb.readByAdmin ? 'success' : 'warning'} className="text-[10px]">
                                    {fb.readByAdmin ? 'Admin đã đọc' : 'Chưa đọc'}
                                  </Badge>
                                  <span className="tabular-nums text-slate-500">{formatDateTime(fb.createdAt)}</span>
                                </div>
                              </div>
                              <div className="font-semibold text-slate-900">{fb.title}</div>
                              <p className="text-slate-700 leading-relaxed">{fb.content}</p>
                              {fb.recipientTeacherNames.length > 0 && (
                                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                                  <FileSpreadsheet className="h-3 w-3 shrink-0" />
                                  <span>GV nhận: {fb.recipientTeacherNames.join(', ')}</span>
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
