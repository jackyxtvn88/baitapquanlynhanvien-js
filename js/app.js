(function () {
	// Khoa localStorage de luu danh sach nhan vien
	const STORAGE_KEY = 'EMPLOYEE_LIST';
	// Bang he so luong theo tung chuc vu
	const positionMap = {
		'Giám đốc': 3,
		'Trưởng Phòng': 2,
		'Nhân Viên': 1
	};

	// Lop mo ta doi tuong nhan vien + cac tinh toan phu tro
	class Employee {
		constructor({ account, name, email, password, startDate, baseSalary, position, workHours }) {
			this.account = account;
			this.name = name;
			this.email = email;
			this.password = password;
			this.startDate = startDate;
			this.baseSalary = baseSalary;
			this.position = position;
			this.workHours = workHours;
			this.totalSalary = this.calcTotalSalary();
			this.employeeType = this.classifyEmployee();
		}

		calcTotalSalary() {
			const multiplier = positionMap[this.position] || 1;
			return this.baseSalary * multiplier;
		}

		classifyEmployee() {
			if (this.workHours >= 192) return 'Xuất sắc';
			if (this.workHours >= 176) return 'Giỏi';
			if (this.workHours >= 160) return 'Khá';
			return 'Trung bình';
		}
	}

		document.addEventListener('DOMContentLoaded', () => {
		// Cache toan bo DOM element can dung mot lan
		const accountInput = document.getElementById('tknv');
		const nameInput = document.getElementById('name');
		const emailInput = document.getElementById('email');
		const passwordInput = document.getElementById('password');
		const dateInput = document.getElementById('datepicker');
		const baseSalaryInput = document.getElementById('luongCB');
		const positionSelect = document.getElementById('chucvu');
		const workHoursInput = document.getElementById('gioLam');
		const addBtn = document.getElementById('btnThemNV');
		const updateBtn = document.getElementById('btnCapNhat');
		const openModalBtn = document.getElementById('btnThem');
		const closeModalBtn = document.getElementById('btnDong');
		const headerTitle = document.getElementById('header-title');
		const tableBody = document.getElementById('tableDanhSach');
		const searchInput = document.getElementById('searchName');
		const searchBtn = document.getElementById('btnTimNV');
		const sortAscBtn = document.getElementById('SapXepTang');
		const sortDescBtn = document.getElementById('SapXepGiam');

		const errorSpans = {
			account: document.getElementById('tbTKNV'),
			name: document.getElementById('tbTen'),
			email: document.getElementById('tbEmail'),
			password: document.getElementById('tbMatKhau'),
			startDate: document.getElementById('tbNgay'),
			baseSalary: document.getElementById('tbLuongCB'),
			position: document.getElementById('tbChucVu'),
			workHours: document.getElementById('tbGiolam')
		};

		// Khoi tao trang thai ban dau
		let employees = loadEmployees();
		let editingAccount = null;

		init();

		function init() {
			// Tai bang nhan vien & gan su kien
			renderEmployees(employees);
			bindEvents();
			setCreateMode();
		}

		function bindEvents() {
			// Su ly cac action nguoi dung thao tac tren UI
			addBtn.addEventListener('click', handleCreateEmployee);
			updateBtn.addEventListener('click', handleUpdateEmployee);
			openModalBtn.addEventListener('click', setCreateMode);
			closeModalBtn.addEventListener('click', resetForm);
			searchInput.addEventListener('input', handleSearch);
			searchBtn.addEventListener('click', handleSearch);
			sortAscBtn.addEventListener('click', () => sortEmployees(true));
			sortDescBtn.addEventListener('click', () => sortEmployees(false));
			tableBody.addEventListener('click', handleTableAction);
		}

		function handleCreateEmployee() {
			// Thu thap du lieu va tao moi nhan vien
			const formData = collectFormData();
			if (!validate(formData)) return;
			if (employees.some(emp => emp.account === formData.account)) {
				setError('account', 'Tài khoản đã tồn tại.');
				return;
			}
			employees.push(new Employee(formData));
			saveEmployees();
			renderEmployees(employees);
			resetForm();
			$('#myModal').modal('hide');
		}

		function handleUpdateEmployee() {
			// Cap nhat nhan vien dang chon
			if (!editingAccount) return;
			const formData = collectFormData();
			if (!validate(formData, true)) return;
			if (formData.account !== editingAccount && employees.some(emp => emp.account === formData.account)) {
				setError('account', 'Tài khoản đã tồn tại.');
				return;
			}
			const idx = employees.findIndex(emp => emp.account === editingAccount);
			if (idx === -1) return;
			employees[idx] = new Employee(formData);
			saveEmployees();
			renderEmployees(employees);
			resetForm();
			$('#myModal').modal('hide');
		}

		function handleTableAction(event) {
			// Nhan edit/delete tu bang danh sach
			const button = event.target.closest('button[data-action]');
			if (!button) return;
			const account = button.dataset.account;
			if (button.dataset.action === 'edit') {
				startEdit(account);
			} else if (button.dataset.action === 'delete') {
				deleteEmployee(account);
			}
		}

		function handleSearch() {
			// Loc nhanh theo loai nhan vien
			const keyword = searchInput.value.trim().toLowerCase();
			if (!keyword) {
				renderEmployees(employees);
				return;
			}
			const filtered = employees.filter(emp => emp.employeeType.toLowerCase().includes(keyword));
			renderEmployees(filtered);
		}

		function sortEmployees(isAscending) {
			// Sap xep tai khoan tang/giam
			employees.sort((a, b) => {
				const accountA = parseInt(a.account, 10);
				const accountB = parseInt(b.account, 10);
				if (isNaN(accountA) || isNaN(accountB)) {
					return isAscending ? a.account.localeCompare(b.account) : b.account.localeCompare(a.account);
				}
				return isAscending ? accountA - accountB : accountB - accountA;
			});
			renderEmployees(employees);
		}

		function startEdit(account) {
			// Do du lieu len form de sua
			const employee = employees.find(emp => emp.account === account);
			if (!employee) return;
			editingAccount = employee.account;
			accountInput.value = employee.account;
			nameInput.value = employee.name;
			emailInput.value = employee.email;
			passwordInput.value = employee.password;
			dateInput.value = employee.startDate;
			baseSalaryInput.value = employee.baseSalary;
			positionSelect.value = employee.position;
			workHoursInput.value = employee.workHours;
			setEditMode();
			clearErrors();
			$('#myModal').modal('show');
		}

		function deleteEmployee(account) {
			// Xoa nhan vien va luu lai
			if (!window.confirm('Bạn có chắc muốn xóa nhân viên này?')) return;
			employees = employees.filter(emp => emp.account !== account);
			saveEmployees();
			renderEmployees(employees);
		}

		function collectFormData() {
			// Lay toan bo gia tri tu form nhap lieu
			return {
				account: accountInput.value.trim(),
				name: nameInput.value.trim(),
				email: emailInput.value.trim(),
				password: passwordInput.value,
				startDate: dateInput.value.trim(),
				baseSalary: parseNumber(baseSalaryInput.value),
				position: positionSelect.value,
				workHours: parseNumber(workHoursInput.value)
			};
		}

		function parseNumber(value) {
			// Loai bo dau phay/khoang trang truoc khi chuyen sang Number
			if (typeof value !== 'string') return Number(value);
			const normalized = value.replace(/[,\s]/g, '');
			return Number(normalized);
		}

		function validate(data, isEdit = false) {
			// Thuc hien tat ca rang buoc dau vao
			let isValid = true;

			if (!data.account) {
				setError('account', 'Tài khoản không được để trống.');
				isValid = false;
			} else if (!/^[A-Za-z0-9]{4,10}$/.test(data.account)) {
				setError('account', 'Tài khoản 4-10 ký tự chữ hoặc số.');
				isValid = false;
			} else {
				setError('account', '');
			}

			if (!data.name) {
				setError('name', 'Họ tên không được để trống.');
				isValid = false;
			} else if (!/^[A-Za-zÀ-ỹ\s]+$/.test(data.name)) {
				setError('name', 'Họ tên chỉ bao gồm chữ.');
				isValid = false;
			} else {
				setError('name', '');
			}

			if (!data.email) {
				setError('email', 'Email không được để trống.');
				isValid = false;
			} else if (!/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(data.email)) {
				setError('email', 'Email không đúng định dạng.');
				isValid = false;
			} else {
				setError('email', '');
			}

			if (!data.password) {
				setError('password', 'Mật khẩu không được để trống.');
				isValid = false;
			} else if (!/^(?=.*\d)(?=.*[A-Za-z]).{6,10}$/.test(data.password)) {
				setError('password', 'Mật khẩu 6-10 ký tự, gồm chữ và số.');
				isValid = false;
			} else {
				setError('password', '');
			}

			if (!data.startDate) {
				setError('startDate', 'Ngày làm không được để trống.');
				isValid = false;
			} else if (!/^(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])\/\d{4}$/.test(data.startDate)) {
				setError('startDate', 'Ngày làm phải theo định dạng mm/dd/yyyy.');
				isValid = false;
			} else {
				setError('startDate', '');
			}

			if (Number.isNaN(data.baseSalary)) {
				setError('baseSalary', 'Lương cơ bản không được để trống.');
				isValid = false;
			} else if (data.baseSalary < 1000000 || data.baseSalary > 20000000) {
				setError('baseSalary', 'Lương cơ bản từ 1.000.000 đến 20.000.000.');
				isValid = false;
			} else {
				setError('baseSalary', '');
			}

			if (!positionMap[data.position]) {
				setError('position', 'Vui lòng chọn chức vụ hợp lệ.');
				isValid = false;
			} else {
				setError('position', '');
			}

			if (Number.isNaN(data.workHours)) {
				setError('workHours', 'Giờ làm không được để trống.');
				isValid = false;
			} else if (data.workHours < 80 || data.workHours > 200) {
				setError('workHours', 'Giờ làm từ 80 đến 200 giờ.');
				isValid = false;
			} else {
				setError('workHours', '');
			}

			return isValid;
		}

		function renderEmployees(list) {
			// In danh sach ra table, bao gom cac nut hanh dong
			if (!Array.isArray(list) || list.length === 0) {
				tableBody.innerHTML = '<tr><td colspan="8" class="text-center">Chưa có nhân viên nào.</td></tr>';
				return;
			}
			tableBody.innerHTML = list
				.map(emp => `
					<tr>
						<td>${escapeHtml(emp.account)}</td>
						<td>${escapeHtml(emp.name)}</td>
						<td>${escapeHtml(emp.email)}</td>
						<td>${escapeHtml(emp.startDate)}</td>
						<td>${escapeHtml(emp.position)}</td>
						<td>${formatCurrency(emp.totalSalary)}</td>
						<td>${escapeHtml(emp.employeeType)}</td>
						<td class="text-nowrap">
							<button class="btn btn-info btn-sm mr-2" data-action="edit" data-account="${emp.account}">Sửa</button>
							<button class="btn btn-danger btn-sm" data-action="delete" data-account="${emp.account}">Xóa</button>
						</td>
					</tr>
				`)
				.join('');
		}

		function setCreateMode() {
			// Chuyen form sang che do them moi
			editingAccount = null;
			addBtn.style.display = 'inline-block';
			updateBtn.style.display = 'none';
			accountInput.disabled = false;
			headerTitle.textContent = 'Thêm nhân viên';
			resetForm();
		}

		function setEditMode() {
			// Chuyen form sang che do cap nhat
			addBtn.style.display = 'none';
			updateBtn.style.display = 'inline-block';
			accountInput.disabled = true;
			headerTitle.textContent = 'Cập nhật nhân viên';
		}

		function resetForm() {
			// Xoa sach form va thong bao loi
			if (!editingAccount) {
				accountInput.value = '';
			}
			nameInput.value = '';
			emailInput.value = '';
			passwordInput.value = '';
			dateInput.value = '';
			baseSalaryInput.value = '';
			positionSelect.selectedIndex = 0;
			workHoursInput.value = '';
			clearErrors();
		}

		function clearErrors() {
			// Xoa noi dung thong bao loi
			Object.values(errorSpans).forEach(span => {
				if (span) span.textContent = '';
			});
		}

		function setError(field, message) {
			// Hien thi thong bao loi theo tung truong
			if (errorSpans[field]) {
				errorSpans[field].textContent = message;
			}
		}

		function saveEmployees() {
			// Ghi du lieu xuong localStorage o dang thuan
			const plainData = employees.map(emp => ({
				account: emp.account,
				name: emp.name,
				email: emp.email,
				password: emp.password,
				startDate: emp.startDate,
				baseSalary: emp.baseSalary,
				position: emp.position,
				workHours: emp.workHours
			}));
			localStorage.setItem(STORAGE_KEY, JSON.stringify(plainData));
		}

		function loadEmployees() {
			// Doc du lieu tu localStorage va khoi tao lai doi tuong
			try {
				const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
				if (!Array.isArray(data)) return [];
				return data.map(item => new Employee(item));
			} catch (error) {
				console.error('Không thể đọc dữ liệu nhân viên:', error);
				return [];
			}
		}

		function formatCurrency(value) {
			// Dinh dang luong theo tien te VND
			if (typeof value !== 'number' || Number.isNaN(value)) return '0';
			return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
		}

		function escapeHtml(str) {
			// Tranh loi XSS khi in ra table
			return String(str)
				.replace(/&/g, '&amp;')
				.replace(/</g, '&lt;')
				.replace(/>/g, '&gt;')
				.replace(/"/g, '&quot;')
				.replace(/'/g, '&#39;');
		}
	});
})();
