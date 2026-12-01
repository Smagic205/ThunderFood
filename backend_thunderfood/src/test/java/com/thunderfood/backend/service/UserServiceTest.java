package com.thunderfood.backend.service;

import com.thunderfood.backend.dto.user.ChangePasswordRequest;
import com.thunderfood.backend.dto.user.CustomerProfileResponse;
import com.thunderfood.backend.dto.user.UpdateCustomerProfileRequest;
import com.thunderfood.backend.entity.Role;
import com.thunderfood.backend.entity.User;
import com.thunderfood.backend.exception.ResourceNotFoundException;
import com.thunderfood.backend.repository.UserRepository;
import com.thunderfood.backend.service.impl.UserServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private com.thunderfood.backend.repository.AddressRepository addressRepository;

    @Mock
    private CloudinaryService cloudinaryService;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private UserServiceImpl userService;


    private User mockUser;
    private Role customerRole;

    @BeforeEach
    void setUp() {
        customerRole = Role.builder()
                .id(1)
                .name("CUSTOMER")
                .build();

        mockUser = User.builder()
                .id(1L)
                .fullName("Nguyễn Văn A")
                .email("khachhang@gmail.com")
                .phone("0987654321")
                .avatarUrl("https://example.com/avatar.jpg")
                .role(customerRole)
                .authProvider("LOCAL")
                .status("ACTIVE")
                .createdAt(LocalDateTime.now().minusDays(10))
                .updatedAt(LocalDateTime.now().minusDays(1))
                .build();
    }

    @Test
    @DisplayName("Lấy thông tin khách hàng thành công - Trả về đầy đủ email, tên, số điện thoại")
    void getCustomerProfile_Success() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(mockUser));

        CustomerProfileResponse response = userService.getCustomerProfile(1L);

        assertNotNull(response);
        assertEquals(1L, response.getId());
        assertEquals("khachhang@gmail.com", response.getEmail());
        assertEquals("Nguyễn Văn A", response.getFullName());
        assertEquals("0987654321", response.getPhone());
        assertEquals("CUSTOMER", response.getRole());
        verify(userRepository, times(1)).findById(1L);
    }

    @Test
    @DisplayName("Lấy thông tin khách hàng thất bại khi không tìm thấy ID")
    void getCustomerProfile_NotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> userService.getCustomerProfile(99L));
        verify(userRepository, times(1)).findById(99L);
    }

    @Test
    @DisplayName("Cập nhật thông tin khách hàng thành công - Email không đổi và được trả về trong response")
    void updateCustomerProfile_Success() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(mockUser));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UpdateCustomerProfileRequest request = UpdateCustomerProfileRequest.builder()
                .fullName("Nguyễn Văn B (Mới)")
                .phone("0912345678")
                .avatarUrl("https://example.com/new-avatar.jpg")
                .build();

        CustomerProfileResponse response = userService.updateCustomerProfile(1L, request);

        assertNotNull(response);
        assertEquals(1L, response.getId());
        // Tên và SĐT đã được cập nhật
        assertEquals("Nguyễn Văn B (Mới)", response.getFullName());
        assertEquals("0912345678", response.getPhone());
        assertEquals("https://example.com/new-avatar.jpg", response.getAvatarUrl());

        // Email giữ nguyên không đổi và được trả về trong response
        assertEquals("khachhang@gmail.com", response.getEmail());
        assertEquals("khachhang@gmail.com", mockUser.getEmail());

        verify(userRepository, times(1)).findById(1L);
        verify(userRepository, times(1)).save(mockUser);
    }

    @Test
    @DisplayName("Cập nhật thông tin khách hàng thất bại khi không tìm thấy user")
    void updateCustomerProfile_NotFound() {
        when(userRepository.findById(999L)).thenReturn(Optional.empty());

        UpdateCustomerProfileRequest request = UpdateCustomerProfileRequest.builder()
                .fullName("Ai Đó")
                .phone("0987654321")
                .build();

        assertThrows(ResourceNotFoundException.class, () -> userService.updateCustomerProfile(999L, request));
        verify(userRepository, times(1)).findById(999L);
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Cập nhật avatar thành công qua Cloudinary")
    void updateAvatar_Success() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(mockUser));
        when(cloudinaryService.uploadImage(any(), eq("thunderfood/avatars")))
                .thenReturn(com.thunderfood.backend.dto.upload.ImageUploadResponse.builder()
                        .imageUrl("https://res.cloudinary.com/avatar-uploaded.jpg")
                        .build());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        org.springframework.mock.web.MockMultipartFile file = new org.springframework.mock.web.MockMultipartFile(
                "file", "avatar.png", "image/png", "avatar bytes".getBytes()
        );

        CustomerProfileResponse response = userService.updateAvatar(1L, file);

        assertNotNull(response);
        assertEquals("https://res.cloudinary.com/avatar-uploaded.jpg", response.getAvatarUrl());
        assertEquals("https://res.cloudinary.com/avatar-uploaded.jpg", mockUser.getAvatarUrl());
        verify(userRepository).save(mockUser);
    }

    @Test
    @DisplayName("Cập nhật avatar thất bại khi không tìm thấy user")
    void updateAvatar_NotFound() {
        when(userRepository.findById(999L)).thenReturn(Optional.empty());

        org.springframework.mock.web.MockMultipartFile file = new org.springframework.mock.web.MockMultipartFile(
                "file", "avatar.png", "image/png", "avatar bytes".getBytes()
        );

        assertThrows(ResourceNotFoundException.class, () -> userService.updateAvatar(999L, file));
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Đổi mật khẩu thành công cho tài khoản LOCAL")
    void changePassword_Success() {
        mockUser.setPasswordHash("encoded-old");
        when(userRepository.findById(1L)).thenReturn(Optional.of(mockUser));
        when(passwordEncoder.matches("OldPass@123", "encoded-old")).thenReturn(true);
        when(passwordEncoder.matches("NewPass@123", "encoded-old")).thenReturn(false);
        when(passwordEncoder.encode("NewPass@123")).thenReturn("encoded-new");

        ChangePasswordRequest request = ChangePasswordRequest.builder()
                .currentPassword("OldPass@123")
                .newPassword("NewPass@123")
                .build();

        userService.changePassword(1L, request);

        assertEquals("encoded-new", mockUser.getPasswordHash());
        verify(userRepository).save(mockUser);
    }

    @Test
    @DisplayName("Đổi mật khẩu thất bại khi mật khẩu hiện tại không đúng")
    void changePassword_WrongCurrentPassword() {
        mockUser.setPasswordHash("encoded-old");
        when(userRepository.findById(1L)).thenReturn(Optional.of(mockUser));
        when(passwordEncoder.matches("WrongPass@1", "encoded-old")).thenReturn(false);

        ChangePasswordRequest request = ChangePasswordRequest.builder()
                .currentPassword("WrongPass@1")
                .newPassword("NewPass@123")
                .build();

        assertThrows(IllegalArgumentException.class, () -> userService.changePassword(1L, request));
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Đổi mật khẩu bị từ chối với tài khoản Google OAuth")
    void changePassword_GoogleUserRejected() {
        mockUser.setAuthProvider("GOOGLE");
        mockUser.setPasswordHash(null);
        when(userRepository.findById(1L)).thenReturn(Optional.of(mockUser));

        ChangePasswordRequest request = ChangePasswordRequest.builder()
                .currentPassword("OldPass@123")
                .newPassword("NewPass@123")
                .build();

        assertThrows(IllegalArgumentException.class, () -> userService.changePassword(1L, request));
        verify(userRepository, never()).save(any());
    }
}

