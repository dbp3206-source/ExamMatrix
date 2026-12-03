import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Eye, History, Lock, Plus, Search, Unlock } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/api/service'
import { useAuth } from '@/auth/AuthContext'
import { authMethodMeta, isAnyAdminRole, roleLabel } from '@/constants'
import { formatDate, formatDateTime } from '@/utils'
import { validateBcryptPasswordLength } from '@/utils/passwordValidation'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/ui/data-table'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { EmptyState, ErrorState, FieldError, LoadingState, PageHeader, Pagination } from '@/components/common/StateFeedback'
import UserDetailDialog from '@/components/users/UserDetailDialog'

function getInitials(fullName) {
  const trimmed = fullName?.trim()
  if (!trimmed) return 'U'
  const parts = trimmed.split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function UserFormDialog({ onClose }) {
  const queryClient = useQueryClient()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    defaultValues: { username: '', fullName: '', email: '', password: '', role: 'TEACHER' },
  })

  const mutation = useMutation({
    mutationFn: api.createUser,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success(`Đã tạo tài khoản ${roleLabel(created?.role)} thành công`)
      onClose()
    },
    onError: (error) => {
      const fieldErrors = error.fieldErrors || error.response?.data?.fieldErrors || {}
      Object.entries(fieldErrors).forEach(([name, message]) => setError(name, { message }))
      if (!Object.keys(fieldErrors).length) {
        setError('root', { message: error.message || error.response?.data?.message || 'Không thể tạo tài khoản' })
      }
    },
  })

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !mutation.isPending) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tạo tài khoản nhân sự mới</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate className="space-y-4">
          {errors.root && (
            <Alert variant="destructive">
              <AlertDescription>{errors.root.message}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="u-username">Tên đăng nhập</Label>
              <Input
                id="u-username"
                autoComplete="off"
                maxLength={30}
                placeholder="VD: nguyen_van_a"
                {...register('username', {
                  required: 'Tên đăng nhập là bắt buộc',
                  minLength: { value: 3, message: 'Tối thiểu 3 ký tự' },
                  maxLength: { value: 30, message: 'Tối đa 30 ký tự' },
                  pattern: {
                    value: /^[a-zA-Z0-9_]{3,30}$/,
                    message: 'Tên đăng nhập từ 3-30 ký tự, chỉ gồm chữ cái, chữ số và gạch dưới',
                  },
                })}
              />
              <FieldError>{errors.username?.message}</FieldError>
            </div>

            <div>
              <Label htmlFor="u-fullname">Họ và tên</Label>
              <Input
                id="u-fullname"
                maxLength={100}
                placeholder="VD: Nguyễn Văn A"
                {...register('fullName', {
                  required: 'Họ tên là bắt buộc',
                  pattern: {
                    value: /^[\p{L}\p{M} ’'-]{2,100}$/u,
                    message: 'Dùng chữ cái, khoảng trắng, dấu nối hoặc dấu nháy',
                  },
                })}
              />
              <FieldError>{errors.fullName?.message}</FieldError>
            </div>

            <div>
              <Label htmlFor="u-email">Địa chỉ Email</Label>
              <Input
                id="u-email"
                type="email"
                placeholder="VD: a.nguyen@truong.edu.vn"
                {...register('email', {
                  required: 'Email là bắt buộc',
                  pattern: { value: /^\S+@\S+\.\S+$/, message: 'Địa chỉ email không hợp lệ' },
                })}
              />
              <FieldError>{errors.email?.message}</FieldError>
            </div>

            <div>
              <Label htmlFor="u-form-role">Vai trò</Label>
              <Select id="u-form-role" {...register('role', { required: true })}>
                <option value="TEACHER">Giáo viên bộ môn</option>
                <option value="CONTENT_ADMIN">Admin nội dung</option>
                <option value="USER_ADMIN">Admin người dùng</option>
              </Select>
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="u-password">Mật khẩu khởi tạo</Label>
              <Input
                id="u-password"
                type="password"
                autoComplete="new-password"
                placeholder="Tối thiểu 8 ký tự"
                {...register('password', {
                  required: 'Mật khẩu là bắt buộc',
                  minLength: { value: 8, message: 'Mật khẩu cần ít nhất 8 ký tự' },
                  validate: (value) => validateBcryptPasswordLength(value),
                })}
              />
              <FieldError>{errors.password?.message}</FieldError>
              <p className="mt-1 text-[11px] text-slate-500">Tối đa 72 byte UTF-8.</p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
              Hủy
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Đang tạo...' : 'Tạo tài khoản'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function StudentNameWarningDialog({ student, onClose }) {
  const queryClient = useQueryClient()
  const [reason, setReason] = useState(
    'Tên hiển thị hiện tại chưa đúng họ tên hoặc không phù hợp quy định. Vui lòng cập nhật lại họ tên trong Hồ sơ cá nhân.'
  )
  const [formError, setFormError] = useState('')

  const warningsQuery = useQuery({
    queryKey: ['user-name-warnings', student.id],
    queryFn: () => api.getStudentNameWarnings(student.id),
  })

  const sendMutation = useMutation({
    mutationFn: (payload) => api.sendStudentNameWarning(student.id, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['user-name-warnings', student.id] })
      queryClient.invalidateQueries({ queryKey: ['user-detail', student.id] })
      toast.success(
        res?.emailDelivered
          ? `Đã gửi cảnh báo đổi tên trong hệ thống và qua email tới ${student.fullName}`
          : `Đã ghi nhận và gửi cảnh báo đổi tên tới ${student.fullName}`
      )
      setFormError('')
    },
    onError: (err) => {
      setFormError(err.message || 'Không thể gửi cảnh báo đổi tên')
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = reason.trim()
    if (!trimmed) {
      setFormError('Vui lòng nhập nội dung cảnh báo yêu cầu đổi tên')
      return
    }
    sendMutation.mutate({ reason: trimmed })
  }

  const history = warningsQuery.data || []

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !sendMutation.isPending) onClose() }}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Cảnh báo đổi tên học sinh</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
            <div className="font-bold text-slate-900">{student.fullName}</div>
            <div className="mt-0.5 text-xs text-slate-500">
              @{student.username} · {student.email}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {formError && (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}
            <div>
              <Label htmlFor="warn-reason">Nội dung cảnh báo yêu cầu đổi tên</Label>
              <Textarea
                id="warn-reason"
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Nhập lý do cảnh báo và yêu cầu học sinh cập nhật lại tên..."
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Hệ thống không tự ý xóa tài khoản; khi học sinh tự đổi tên, toàn bộ kết quả thi và dữ liệu lớp vẫn được giữ nguyên.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={sendMutation.isPending}>
                Đóng
              </Button>
              <Button type="submit" variant="amber" disabled={sendMutation.isPending}>
                <AlertTriangle className="h-4 w-4" />
                {sendMutation.isPending ? 'Đang gửi...' : 'Gửi cảnh báo đổi tên'}
              </Button>
            </div>
          </form>

          <div className="border-t border-slate-200 pt-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <History className="h-3.5 w-3.5" />
              Lịch sử cảnh báo ({history.length})
            </div>
            {warningsQuery.isLoading ? (
              <div className="text-xs text-slate-500">Đang tải lịch sử cảnh báo...</div>
            ) : history.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-3 text-xs text-slate-500">
                Chưa có cảnh báo nào được gửi tới tài khoản học sinh này.
              </div>
            ) : (
              <ul className="max-h-52 space-y-2 overflow-y-auto pr-1">
                {history.map((item) => (
                  <li key={item.id} className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800">Người gửi: {item.senderName}</span>
                      <div className="flex items-center gap-1.5">
                        <Badge variant={item.read ? 'success' : 'warning'} className="text-[10px]">
                          {item.read ? 'Đã đọc' : 'Chưa đọc'}
                        </Badge>
                        <span className="text-[11px] text-slate-500 tabular-nums">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1 text-slate-700 leading-relaxed">{item.reason}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default function UsersPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [detailTarget, setDetailTarget] = useState(null)
  const [warningTarget, setWarningTarget] = useState(null)
  const [filters, setFilters] = useState({ search: '', role: '', status: '', page: 0, size: 10 })

  useEffect(() => {
    document.title = 'Quản lý người dùng | Exam Matrix'
  }, [])

  const users = useQuery({
    queryKey: ['users', filters],
    queryFn: () => api.getUsers(filters),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => api.updateUserStatus(id, status),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['user-detail', variables.id] })
      toast.success(variables.status === 'LOCKED' ? 'Đã khóa quyền truy cập tài khoản' : 'Đã mở khóa tài khoản thành công')
    },
    onError: (error) => toast.error(error.message || 'Không thể cập nhật trạng thái'),
  })

  const setFilter = (name, value) =>
    setFilters((prev) => ({ ...prev, [name]: value, page: name === 'page' ? value : 0 }))

  const isUserAdminOnly = user?.role === 'USER_ADMIN'

  const columns = useMemo(
    () => [
      {
        accessorKey: 'fullName',
        header: 'Người dùng',
        meta: { headClassName: 'min-w-[220px]', cellClassName: 'min-w-[220px]' },
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-xs font-bold text-white shadow-xs">
                {getInitials(item.fullName)}
              </div>
              <div className="min-w-0 max-w-[240px]">
                <button
                  type="button"
                  onClick={() => setDetailTarget(item)}
                  className="block max-w-full truncate text-left font-bold text-slate-900 hover:text-indigo-700 hover:underline cursor-pointer"
                  title={`Xem chi tiết ${item.fullName}`}
                >
                  {item.fullName}
                </button>
                <div className="truncate text-xs text-slate-500" title={item.email}>{item.email}</div>
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: 'username',
        header: 'Tên đăng nhập',
        meta: { headClassName: 'w-[175px]', cellClassName: 'w-[175px]' },
        cell: ({ row }) => (
          <code
            className="inline-block max-w-[160px] truncate rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800 align-middle"
            title={row.original.username}
          >
            {row.original.username}
          </code>
        ),
      },
      {
        accessorKey: 'authMethod',
        header: 'Đăng nhập',
        meta: { headClassName: 'w-[120px] whitespace-nowrap', cellClassName: 'w-[120px] whitespace-nowrap' },
        cell: ({ row }) => {
          const meta = authMethodMeta(row.original.authMethod)
          return (
            <Badge className="whitespace-nowrap inline-flex items-center" variant={meta.variant}>
              {meta.shortLabel}
            </Badge>
          )
        },
      },
      {
        accessorKey: 'role',
        header: 'Vai trò',
        meta: { headClassName: 'w-[130px] whitespace-nowrap', cellClassName: 'w-[130px] whitespace-nowrap' },
        cell: ({ row }) => {
          const r = row.original.role
          return (
            <Badge className="whitespace-nowrap inline-flex items-center" variant={isAnyAdminRole(r) ? 'amber' : r === 'TEACHER' ? 'indigo' : 'teal'}>
              {roleLabel(r)}
            </Badge>
          )
        },
      },
      {
        accessorKey: 'status',
        header: 'Trạng thái',
        meta: { headClassName: 'w-[140px] whitespace-nowrap', cellClassName: 'w-[140px] whitespace-nowrap' },
        cell: ({ row }) => (
          <Badge className="whitespace-nowrap inline-flex items-center" variant={row.original.status === 'ACTIVE' ? 'success' : 'danger'}>
            {row.original.status === 'ACTIVE' ? 'Đang hoạt động' : 'Đã khóa'}
          </Badge>
        ),
      },
      {
        accessorKey: 'createdAt',
        header: 'Ngày tạo',
        meta: { headClassName: 'w-[130px] whitespace-nowrap', cellClassName: 'w-[130px] whitespace-nowrap' },
        cell: ({ row }) => <span className="text-xs text-slate-500 whitespace-nowrap tabular-nums">{formatDate(row.original.createdAt)}</span>,
      },
      {
        id: 'actions',
        header: 'Thao tác',
        meta: { headClassName: 'text-right whitespace-nowrap min-w-[270px]', cellClassName: 'text-right whitespace-nowrap min-w-[270px]' },
        cell: ({ row }) => {
          const item = row.original
          const viewButton = (
            <Button
              variant="outline"
              size="sm"
              className="whitespace-nowrap"
              onClick={() => setDetailTarget(item)}
            >
              <Eye className="h-3.5 w-3.5 text-indigo-600" />
              Chi tiết
            </Button>
          )
          if (item.id === user?.id) {
            return (
              <div className="inline-flex items-center justify-end gap-2 whitespace-nowrap">
                <span className="text-xs font-medium text-slate-400">Tài khoản hiện tại</span>
                {viewButton}
              </div>
            )
          }
          if (isUserAdminOnly && item.role === 'ADMIN') {
            return (
              <div className="inline-flex items-center justify-end gap-2 whitespace-nowrap">
                <span className="text-xs font-medium text-slate-400">Được bảo vệ</span>
                {viewButton}
              </div>
            )
          }
          return (
            <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
              {viewButton}
              {item.role === 'STUDENT' && (
                <Button
                  variant="outline"
                  size="sm"
                  className="whitespace-nowrap"
                  onClick={() => setWarningTarget(item)}
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  Cảnh báo tên
                </Button>
              )}
              {item.status === 'ACTIVE' ? (
                <Button
                  variant="destructive"
                  size="sm"
                  className="whitespace-nowrap"
                  disabled={statusMutation.isPending}
                  onClick={() => statusMutation.mutate({ id: item.id, status: 'LOCKED' })}
                >
                  <Lock className="h-3.5 w-3.5" />
                  Khóa tài khoản
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="whitespace-nowrap"
                  disabled={statusMutation.isPending}
                  onClick={() => statusMutation.mutate({ id: item.id, status: 'ACTIVE' })}
                >
                  <Unlock className="h-3.5 w-3.5" />
                  Mở khóa
                </Button>
              )}
            </div>
          )
        },
      },
    ],
    [statusMutation, user?.id, isUserAdminOnly]
  )

  return (
    <div className="space-y-5">
      <PageHeader
        accent="indigo"
        eyebrow="QUẢN TRỊ HỆ THỐNG"
        title="Quản lý người dùng"
        description="Tạo tài khoản nhân sự, kiểm tra tên học sinh và kiểm soát trạng thái truy cập hệ thống."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Thêm tài khoản
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:grid-cols-3">
        <div>
          <Label htmlFor="u-search">Tìm kiếm</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="u-search"
              value={filters.search}
              onChange={(e) => setFilter('search', e.target.value)}
              placeholder="Tìm họ tên, tài khoản hoặc email..."
              className="pl-9"
            />
          </div>
        </div>
        <div>
          <Label htmlFor="u-role">Vai trò</Label>
          <Select id="u-role" value={filters.role} onChange={(e) => setFilter('role', e.target.value)}>
            <option value="">Tất cả vai trò</option>
            <option value="ADMIN">Admin tổng</option>
            <option value="CONTENT_ADMIN">Admin nội dung</option>
            <option value="USER_ADMIN">Admin người dùng</option>
            <option value="TEACHER">Giáo viên bộ môn</option>
            <option value="STUDENT">Học sinh</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="u-status">Trạng thái</Label>
          <Select id="u-status" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="LOCKED">Đã khóa</option>
          </Select>
        </div>
      </div>

      {users.isSuccess && (
        <div className="text-xs font-semibold text-slate-600 tabular-nums">
          {users.data.totalElements} tài khoản phù hợp
        </div>
      )}

      {users.isLoading ? (
        <LoadingState label="Đang tải danh sách người dùng..." />
      ) : users.isError ? (
        <ErrorState error={users.error} onRetry={users.refetch} />
      ) : !users.data.content.length ? (
        <EmptyState title="Không tìm thấy người dùng phù hợp" description="Thử thay đổi từ khóa hoặc bộ lọc." />
      ) : (
        <>
          <DataTable columns={columns} data={users.data.content} getRowId={(r) => String(r.id)} />
          <Pagination page={users.data.page} totalPages={users.data.totalPages} onChange={(page) => setFilter('page', page)} />
        </>
      )}

      {open && <UserFormDialog onClose={() => setOpen(false)} />}
      {detailTarget && (
        <UserDetailDialog userSummary={detailTarget} onClose={() => setDetailTarget(null)} />
      )}
      {warningTarget && (
        <StudentNameWarningDialog student={warningTarget} onClose={() => setWarningTarget(null)} />
      )}
    </div>
  )
}
