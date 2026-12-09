package com.thunderfood.backend.service.impl;

import com.thunderfood.backend.config.cache.CacheNames;
import com.thunderfood.backend.dto.common.PageResponse;
import com.thunderfood.backend.dto.common.PaginationInfo;
import com.thunderfood.backend.dto.order.CancelOrderRequest;
import com.thunderfood.backend.dto.order.OrderItemResponse;
import com.thunderfood.backend.dto.order.OrderStatusHistoryResponse;
import com.thunderfood.backend.dto.staff.*;
import com.thunderfood.backend.dto.voucher.VoucherClientResponse;
import com.thunderfood.backend.entity.*;
import com.thunderfood.backend.exception.ConflictException;
import com.thunderfood.backend.exception.ResourceNotFoundException;
import com.thunderfood.backend.repository.*;
import com.thunderfood.backend.service.NotificationService;
import com.thunderfood.backend.service.StaffOrderService;
import com.thunderfood.backend.service.VoucherService;
import com.thunderfood.backend.util.DateRangeUtils;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Caching;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class StaffOrderServiceImpl implements StaffOrderService {

    private final OrderRepository orderRepository;
    private final DeliveryPackageRepository deliveryPackageRepository;
    private final OrderStatusHistoryRepository orderStatusHistoryRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final ProductImageRepository productImageRepository;
    private final SystemSettingRepository systemSettingRepository;
    private final ServiceWardRepository serviceWardRepository;
    private final VoucherService voucherService;
    private final NotificationService notificationService;

    @Override
    @Transactional(readOnly = true)
    public PageResponse<StaffOrderListResponse> getStaffOrders(
            String status,
            String district,
            String ward,
            String streetKeyword,
            String search,
            LocalDate startDate,
            LocalDate endDate,
            Pageable pageable
    ) {
        DateRangeUtils.validate(startDate, endDate);
        LocalDateTime startDateTime = DateRangeUtils.toStartOfDay(startDate);
        LocalDateTime endDateTime = DateRangeUtils.toEndOfDay(endDate);

        Specification<Order> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // 1. Lọc theo trạng thái đơn hàng (nếu khác ALL và không rỗng)
            if (status != null && !status.isBlank() && !status.equalsIgnoreCase("ALL")) {
                predicates.add(cb.equal(cb.upper(root.get("status")), status.trim().toUpperCase()));
            }

            // Join tới address và ward để lọc khu vực địa lý
            Join<Order, Address> addressJoin = root.join("address", JoinType.LEFT);
            Join<Address, ServiceWard> wardJoin = addressJoin.join("ward", JoinType.LEFT);

            // 2. Lọc theo Quận/Huyện (Cấp 1)
            if (district != null && !district.isBlank() && !district.equalsIgnoreCase("ALL")) {
                String distPattern = "%" + district.trim().toLowerCase() + "%";
                Predicate matchDistrictEntity = cb.like(cb.lower(wardJoin.get("district")), distPattern);
                Predicate matchDistrictShipping = cb.like(cb.lower(root.get("shippingAddress")), distPattern);
                predicates.add(cb.or(matchDistrictEntity, matchDistrictShipping));
            }

            // 3. Lọc theo Phường/Xã (Cấp 2)
            if (ward != null && !ward.isBlank() && !ward.equalsIgnoreCase("ALL")) {
                String wardPattern = "%" + ward.trim().toLowerCase() + "%";
                Predicate matchWardEntity = cb.like(cb.lower(wardJoin.get("wardName")), wardPattern);
                Predicate matchShippingAddr = cb.like(cb.lower(root.get("shippingAddress")), wardPattern);
                predicates.add(cb.or(matchWardEntity, matchShippingAddr));
            }

            // 4. Lọc theo Số nhà / Ngõ / Tên đường (Cấp 3 để gom đơn gần nhau)
            if (streetKeyword != null && !streetKeyword.isBlank()) {
                String streetPattern = "%" + streetKeyword.trim().toLowerCase() + "%";
                Predicate matchDetail = cb.like(cb.lower(addressJoin.get("detailAddress")), streetPattern);
                Predicate matchShipping = cb.like(cb.lower(root.get("shippingAddress")), streetPattern);
                predicates.add(cb.or(matchDetail, matchShipping));
            }

            // 5. Tìm kiếm theo mã đơn, tên khách, số điện thoại
            if (search != null && !search.isBlank()) {
                String searchPattern = "%" + search.trim().toLowerCase() + "%";
                String phoneNoSpace = search.trim().replaceAll("\\s+", "");

                Predicate matchOrderCode = cb.like(cb.lower(root.get("orderCode")), searchPattern);
                Predicate matchReceiverName = cb.like(cb.lower(root.get("receiverName")), searchPattern);
                Predicate matchPhone = cb.like(root.get("receiverPhone"), "%" + phoneNoSpace + "%");

                predicates.add(cb.or(matchOrderCode, matchReceiverName, matchPhone));
            }

            // 6. Lọc theo khoảng thời gian tạo đơn
            if (startDateTime != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), startDateTime));
            }
            if (endDateTime != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), endDateTime));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        // Ưu tiên FIFO (đơn cũ xử lý trước) đối với các đơn đang cần xử lý (PENDING, CONFIRMED, DELIVERING)
        Sort sort;
        if (pageable.getSort().isSorted()) {
            sort = pageable.getSort();
        } else if ("PENDING".equalsIgnoreCase(status) || "CONFIRMED".equalsIgnoreCase(status) || "DELIVERING".equalsIgnoreCase(status)) {
            sort = Sort.by(Sort.Direction.ASC, "createdAt");
        } else {
            sort = Sort.by(Sort.Direction.DESC, "createdAt");
        }

        Pageable sortedPageable = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
        Page<Order> orderPage = orderRepository.findAll(spec, sortedPageable);

        List<StaffOrderListResponse> content = orderPage.getContent().stream()
                .map(StaffOrderListResponse::fromEntity)
                .toList();

        PaginationInfo pagination = PaginationInfo.builder()
                .page(orderPage.getNumber())
                .size(orderPage.getSize())
                .totalElements(orderPage.getTotalElements())
                .totalPages(orderPage.getTotalPages())
                .hasNext(orderPage.hasNext())
                .hasPrevious(orderPage.hasPrevious())
                .build();

        return PageResponse.<StaffOrderListResponse>builder()
                .content(content)
                .pagination(pagination)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> getDistricts() {
        return serviceWardRepository.findDistinctDistricts();
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> getWardsByDistrict(String district) {
        if (district == null || district.isBlank() || district.equalsIgnoreCase("ALL")) {
            return serviceWardRepository.findByIsActiveTrueOrderByWardNameAsc()
                    .stream()
                    .map(ServiceWard::getWardName)
                    .toList();
        }
        return serviceWardRepository.findByDistrictIgnoreCaseAndIsActiveTrueOrderByWardNameAsc(district.trim())
                .stream()
                .map(ServiceWard::getWardName)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public StaffOrderDetailResponse getStaffOrderDetail(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        return buildStaffOrderDetailResponse(order);
    }

    @Override
    @Transactional
    public StaffOrderDetailResponse confirmOrder(Long orderId, ConfirmOrderRequest request, Long staffId) {
        // Dùng Pessimistic Lock trên Order để chống 2 nhân viên cùng duyệt 1 đơn
        Order order = orderRepository.findByIdWithLock(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        if (!"PENDING".equalsIgnoreCase(order.getStatus())) {
            throw new IllegalStateException("Đơn hàng đã được xử lý bởi nhân viên khác hoặc không còn ở trạng thái PENDING");
        }

        String pkgName = request.getPackageName().trim();
        DeliveryPackage deliveryPackage;

        if (Boolean.TRUE.equals(request.getIsNewPackage())) {
            if (deliveryPackageRepository.existsByPackageName(pkgName)) {
                throw new ConflictException("Gói hàng '" + pkgName + "' đã tồn tại trong hệ thống");
            }
            int maxOrders = getMaxOrdersPerPackage();
            deliveryPackage = DeliveryPackage.builder()
                    .packageName(pkgName)
                    .status("PENDING")
                    .maxOrders(maxOrders)
                    .build();
            deliveryPackage = deliveryPackageRepository.save(deliveryPackage);
            log.info("Tạo gói hàng mới khi xác nhận đơn: packageId={}, packageName={}", deliveryPackage.getId(), pkgName);
        } else {
            // Khóa bi quan bản ghi DeliveryPackage để chống vượt quá max_orders khi nhiều nhân viên cùng thêm đơn
            deliveryPackage = deliveryPackageRepository.findByPackageNameWithLock(pkgName)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy gói hàng '" + pkgName + "'"));

            if (!"PENDING".equalsIgnoreCase(deliveryPackage.getStatus())) {
                throw new IllegalStateException("Chỉ được gộp đơn vào gói hàng chưa giao (trạng thái PENDING)");
            }

            long currentOrders = orderRepository.countByDeliveryPackageId(deliveryPackage.getId());
            if (currentOrders >= deliveryPackage.getMaxOrders()) {
                throw new IllegalStateException("Gói hàng '" + pkgName + "' đã đầy (" + deliveryPackage.getMaxOrders() + " đơn)");
            }
        }

        User staffUser = staffId != null ? userRepository.findById(staffId).orElse(null) : null;

        order.setDeliveryPackage(deliveryPackage);
        order.setStatus("CONFIRMED");
        Order savedOrder = orderRepository.save(order);

        OrderStatusHistory history = OrderStatusHistory.builder()
                .order(savedOrder)
                .status("CONFIRMED")
                .note("Nhân viên xác nhận và gán vào gói " + deliveryPackage.getPackageName())
                .changedBy(staffUser)
                .build();
        orderStatusHistoryRepository.save(history);

        // Bắn thông báo đổi trạng thái đơn cho khách hàng
        notificationService.sendNotification(
                savedOrder.getUser(),
                "Đơn hàng đã được xác nhận",
                "Đơn hàng " + savedOrder.getOrderCode() + " đã được xác nhận và đang được bếp chuẩn bị món.",
                "ORDER_STATUS"
        );

        log.info("Staff đã xác nhận đơn hàng thành công: orderId={}, orderCode={}, package={}",
                savedOrder.getId(), savedOrder.getOrderCode(), deliveryPackage.getPackageName());

        return buildStaffOrderDetailResponse(savedOrder);
    }

    @Override
    @Transactional
    @Caching(evict = {
            @CacheEvict(cacheNames = CacheNames.PRODUCTS_LIST, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_ID, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_SLUG, allEntries = true)
    })
    public StaffOrderDetailResponse cancelOrderByStaff(Long orderId, CancelOrderRequest request, Long staffId) {
        Order order = orderRepository.findByIdWithLock(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        if (!"PENDING".equalsIgnoreCase(order.getStatus())) {
            throw new IllegalStateException("Chỉ đơn hàng đang ở trạng thái PENDING mới có thể hủy tại quầy");
        }

        User staffUser = staffId != null ? userRepository.findById(staffId).orElse(null) : null;

        order.setStatus("CANCELLED");
        Order savedOrder = orderRepository.save(order);

        OrderStatusHistory history = OrderStatusHistory.builder()
                .order(savedOrder)
                .status("CANCELLED")
                .note("Nhân viên hủy đơn: " + request.getReason().trim())
                .changedBy(staffUser)
                .build();
        orderStatusHistoryRepository.save(history);

        // 1. Hoàn tồn kho sản phẩm và lượt sử dụng voucher
        restockOrderItemsAndRevertVouchers(order);

        // Bắn thông báo đơn bị hủy cho khách hàng
        notificationService.sendNotification(
                savedOrder.getUser(),
                "Đơn hàng đã bị hủy",
                "Đơn hàng " + savedOrder.getOrderCode() + " đã bị hủy bởi nhà hàng. Lý do: " + request.getReason().trim(),
                "ORDER_STATUS"
        );

        log.info("Nhân viên hủy đơn hàng: orderId={}, orderCode={}, lý do='{}'",
                orderId, order.getOrderCode(), request.getReason().trim());

        return buildStaffOrderDetailResponse(savedOrder);
    }

    @Override
    @Transactional(readOnly = true)
    public List<DeliveryPackageResponse> getOpenPackages(LocalDate startDate, LocalDate endDate) {
        DateRangeUtils.validate(startDate, endDate);
        List<DeliveryPackage> openPackages = deliveryPackageRepository.findByStatusOrderByCreatedAtDesc("PENDING");
        List<DeliveryPackage> filteredPackages = openPackages.stream()
                .filter(pkg -> DateRangeUtils.isWithinRange(pkg.getCreatedAt(), startDate, endDate))
                .toList();
        if (filteredPackages.isEmpty()) {
            return Collections.emptyList();
        }

        List<Long> packageIds = filteredPackages.stream().map(DeliveryPackage::getId).toList();
        Map<Long, List<String>> orderCodesByPackageId = orderRepository.findByDeliveryPackageIdInOrderByCreatedAtAsc(packageIds)
                .stream()
                .collect(Collectors.groupingBy(
                        o -> o.getDeliveryPackage().getId(),
                        Collectors.mapping(Order::getOrderCode, Collectors.toList())
                ));

        List<DeliveryPackageResponse> responses = new ArrayList<>();
        for (DeliveryPackage pkg : filteredPackages) {
            List<String> orderCodes = orderCodesByPackageId.getOrDefault(pkg.getId(), Collections.emptyList());
            responses.add(DeliveryPackageResponse.fromEntity(pkg, orderCodes));
        }

        return responses;
    }

    @Override
    @Transactional
    public DeliveryPackageResponse claimPackage(Long packageId, Long staffId) {
        // Kiểm tra mỗi shipper chỉ giữ tối đa 1 gói đang giao (DELIVERING)
        if (deliveryPackageRepository.existsByShippedByStaffIdAndStatus(staffId, "DELIVERING")) {
            throw new IllegalStateException("Bạn đang có một gói hàng chưa hoàn thành. Vui lòng giao xong toàn bộ các đơn trong gói hiện tại trước khi nhận gói mới.");
        }

        DeliveryPackage pkg = deliveryPackageRepository.findByIdWithLock(packageId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy gói hàng với ID: " + packageId));

        if (!"PENDING".equalsIgnoreCase(pkg.getStatus())) {
            throw new IllegalStateException("Gói hàng này đã được nhân viên khác nhận hoặc không còn khả dụng.");
        }

        // Chặn nhận gói hàng rỗng để tránh shipper bị kẹt trạng thái DELIVERING
        List<Order> orders = orderRepository.findByDeliveryPackageIdOrderByCreatedAtAsc(packageId);
        if (orders.isEmpty()) {
            throw new IllegalStateException("Gói hàng đang trống, không thể nhận giao gói chưa có đơn hàng nào.");
        }

        User staffUser = userRepository.findById(staffId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên giao hàng với ID: " + staffId));

        pkg.setShippedByStaff(staffUser);
        pkg.setStatus("DELIVERING");
        DeliveryPackage savedPkg = deliveryPackageRepository.save(pkg);

        // Chuyển toàn bộ đơn CONFIRMED trong gói sang DELIVERING
        List<String> orderCodes = new ArrayList<>();

        for (Order o : orders) {
            orderCodes.add(o.getOrderCode());
            if ("CONFIRMED".equalsIgnoreCase(o.getStatus())) {
                o.setStatus("DELIVERING");
                orderRepository.save(o);

                OrderStatusHistory h = OrderStatusHistory.builder()
                        .order(o)
                        .status("DELIVERING")
                        .note("Nhân viên " + staffUser.getFullName() + " nhận chuyến giao hàng (Gói: " + pkg.getPackageName() + ")")
                        .changedBy(staffUser)
                        .build();
                orderStatusHistoryRepository.save(h);

                notificationService.sendNotification(
                        o.getUser(),
                        "Đơn hàng đang trên đường giao",
                        "Đơn hàng " + o.getOrderCode() + " đang được shipper " + staffUser.getFullName() + " giao đến bạn.",
                        "ORDER_STATUS"
                );
            }
        }

        log.info("Nhân viên userId={} đã nhận giao gói packageId={}, tổng {} đơn",
                staffId, packageId, orders.size());

        return DeliveryPackageResponse.fromEntity(savedPkg, orderCodes);
    }

    @Override
    @Transactional
    public StaffOrderDetailResponse deliverOrder(Long orderId, Long staffId) {
        Order order = orderRepository.findByIdWithLock(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        if (!"DELIVERING".equalsIgnoreCase(order.getStatus())) {
            throw new IllegalStateException("Chỉ đơn hàng đang ở trạng thái DELIVERING (đang giao) mới có thể xác nhận đã giao");
        }

        verifyAssignedShipper(order, staffId);

        User staffUser = userRepository.findById(staffId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên với ID: " + staffId));

        order.setStatus("DELIVERED");
        order.setDeliveredAt(LocalDateTime.now());

        // Tự động thu tiền mặt COD (nếu chưa thanh toán)
        String note = "Giao hàng thành công";
        if ("COD".equalsIgnoreCase(order.getPaymentMethod()) && "UNPAID".equalsIgnoreCase(order.getPaymentStatus())) {
            order.setPaymentStatus("PAID");
            note = "Giao hàng thành công. Đã thu tiền mặt COD: " + order.getTotalAmount() + "đ";
        }

        Order savedOrder = orderRepository.save(order);

        OrderStatusHistory history = OrderStatusHistory.builder()
                .order(savedOrder)
                .status("DELIVERED")
                .note(note)
                .changedBy(staffUser)
                .build();
        orderStatusHistoryRepository.save(history);

        notificationService.sendNotification(
                savedOrder.getUser(),
                "Giao hàng thành công",
                "Đơn hàng " + savedOrder.getOrderCode() + " đã được giao thành công. Chúc bạn ngon miệng!",
                "ORDER_STATUS"
        );

        log.info("Giao đơn thành công: orderCode={}, paymentStatus={}", savedOrder.getOrderCode(), savedOrder.getPaymentStatus());

        // Tự động hoàn tất gói hàng nếu tất cả các đơn trong gói đã hoàn tất (DELIVERED hoặc CANCELLED)
        checkAndAutoCompletePackage(savedOrder.getDeliveryPackage());

        return buildStaffOrderDetailResponse(savedOrder);
    }

    @Override
    @Transactional
    @Caching(evict = {
            @CacheEvict(cacheNames = CacheNames.PRODUCTS_LIST, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_ID, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_SLUG, allEntries = true)
    })
    public StaffOrderDetailResponse failDelivery(Long orderId, FailDeliveryRequest request, Long staffId) {
        Order order = orderRepository.findByIdWithLock(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        if (!"DELIVERING".equalsIgnoreCase(order.getStatus())) {
            throw new IllegalStateException("Chỉ đơn hàng đang ở trạng thái DELIVERING mới có thể báo giao thất bại");
        }

        verifyAssignedShipper(order, staffId);

        User staffUser = userRepository.findById(staffId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên với ID: " + staffId));

        order.setStatus("CANCELLED");
        Order savedOrder = orderRepository.save(order);

        // Hoàn tồn kho sản phẩm và lượt sử dụng voucher khi giao hàng thất bại
        restockOrderItemsAndRevertVouchers(savedOrder);

        OrderStatusHistory history = OrderStatusHistory.builder()
                .order(savedOrder)
                .status("CANCELLED")
                .note("Giao hàng thất bại: " + request.getReason().trim())
                .changedBy(staffUser)
                .build();
        orderStatusHistoryRepository.save(history);

        notificationService.sendNotification(
                savedOrder.getUser(),
                "Giao hàng không thành công",
                "Đơn hàng " + savedOrder.getOrderCode() + " giao thất bại vì lý do: " + request.getReason().trim(),
                "ORDER_STATUS"
        );

        log.warn("Giao đơn thất bại: orderCode={}, lý do={}", savedOrder.getOrderCode(), request.getReason().trim());

        // Tự động hoàn tất gói hàng nếu mọi đơn trong gói đã kết thúc
        checkAndAutoCompletePackage(savedOrder.getDeliveryPackage());

        return buildStaffOrderDetailResponse(savedOrder);
    }

    @Override
    @Transactional(readOnly = true)
    public DeliveryPackageResponse getMyHeldPackage(Long staffId) {
        return deliveryPackageRepository.findFirstByShippedByStaffIdAndStatus(staffId, "DELIVERING")
                .map(pkg -> {
                    List<Order> orders = orderRepository.findByDeliveryPackageIdOrderByCreatedAtAsc(pkg.getId());
                    List<String> orderCodes = orders.stream().map(Order::getOrderCode).toList();
                    return DeliveryPackageResponse.fromEntity(pkg, orderCodes);
                })
                .orElse(null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StaffOrderListResponse> getOrdersByPackageId(Long packageId) {
        return orderRepository.findByDeliveryPackageIdOrderByCreatedAtAsc(packageId)
                .stream()
                .map(StaffOrderListResponse::fromEntity)
                .toList();
    }

    // =========================================================================
    // HELPER METHODS
    // =========================================================================

    private void restockOrderItemsAndRevertVouchers(Order order) {
        if (order.getItems() != null && !order.getItems().isEmpty()) {
            List<OrderItem> sortedItems = new ArrayList<>(order.getItems());
            sortedItems.sort(Comparator.comparing(
                    oi -> oi.getProduct() != null && oi.getProduct().getId() != null ? oi.getProduct().getId() : Long.MAX_VALUE
            ));
            for (OrderItem item : sortedItems) {
                Product rawProduct = item.getProduct();
                if (rawProduct != null) {
                    Product product = (rawProduct.getId() != null)
                            ? productRepository.findByIdWithLock(rawProduct.getId()).orElse(rawProduct)
                            : rawProduct;
                    int qty = item.getQuantity() != null ? item.getQuantity() : 0;
                    int currentStock = product.getStockQuantity() != null ? product.getStockQuantity() : 0;
                    product.setStockQuantity(currentStock + qty);
                    int currentSold = product.getSoldCount() != null ? product.getSoldCount() : 0;
                    product.setSoldCount(Math.max(0, currentSold - qty));
                    productRepository.save(product);
                }
            }
        }
        voucherService.revertVoucherUsage(order);
    }

    private void verifyAssignedShipper(Order order, Long staffId) {
        DeliveryPackage pkg = order.getDeliveryPackage();
        if (pkg == null || pkg.getShippedByStaff() == null || !Objects.equals(pkg.getShippedByStaff().getId(), staffId)) {
            throw new AccessDeniedException("Bạn không có quyền thao tác trên đơn hàng thuộc gói giao hàng của nhân viên khác");
        }
    }

    private void checkAndAutoCompletePackage(DeliveryPackage pkg) {
        if (pkg == null) {
            return;
        }

        DeliveryPackage lockedPkg = deliveryPackageRepository.findByIdWithLock(pkg.getId())
                .orElse(pkg);

        if (!"DELIVERING".equalsIgnoreCase(lockedPkg.getStatus())) {
            return;
        }

        List<Order> ordersInPkg = orderRepository.findByDeliveryPackageId(lockedPkg.getId());
        if (ordersInPkg.isEmpty()) {
            return;
        }

        boolean allDone = ordersInPkg.stream()
                .allMatch(o -> "DELIVERED".equalsIgnoreCase(o.getStatus()) || "CANCELLED".equalsIgnoreCase(o.getStatus()));

        if (allDone) {
            lockedPkg.setStatus("COMPLETED");
            lockedPkg.setCompletedAt(LocalDateTime.now());
            deliveryPackageRepository.save(lockedPkg);
            log.info("Tất cả đơn trong gói {} đã xử lý xong. Gói hàng tự động chuyển sang COMPLETED.", lockedPkg.getPackageName());
        }
    }

    private StaffOrderDetailResponse buildStaffOrderDetailResponse(Order order) {
        List<OrderItemResponse> itemResponses = new ArrayList<>();
        if (order.getItems() != null && !order.getItems().isEmpty()) {
            List<Long> productIds = order.getItems().stream()
                    .map(item -> item.getProduct() != null ? item.getProduct().getId() : null)
                    .filter(Objects::nonNull)
                    .toList();
            Map<Long, String> thumbnailMap = loadThumbnailMap(productIds);

            itemResponses = order.getItems().stream()
                    .map(item -> {
                        Product p = item.getProduct();
                        String thumbnail = (p != null) ? thumbnailMap.get(p.getId()) : null;
                        return OrderItemResponse.fromEntity(item, thumbnail);
                    })
                    .toList();
        }

        List<OrderStatusHistoryResponse> historyResponses = orderStatusHistoryRepository
                .findByOrderIdOrderByCreatedAtAsc(order.getId())
                .stream()
                .map(OrderStatusHistoryResponse::fromEntity)
                .toList();

        VoucherClientResponse productVoucherResp = (order.getProductVoucher() != null)
                ? VoucherClientResponse.fromEntity(order.getProductVoucher(), true, null)
                : null;

        VoucherClientResponse shippingVoucherResp = (order.getShippingVoucher() != null)
                ? VoucherClientResponse.fromEntity(order.getShippingVoucher(), true, null)
                : null;

        return StaffOrderDetailResponse.fromEntity(
                order,
                itemResponses,
                historyResponses,
                productVoucherResp,
                shippingVoucherResp
        );
    }

    private Map<Long, String> loadThumbnailMap(List<Long> productIds) {
        if (productIds.isEmpty()) {
            return Collections.emptyMap();
        }
        List<ProductImage> images = productImageRepository.findByProductIdInOrderByPriority(productIds);
        Map<Long, String> map = new HashMap<>();
        for (ProductImage img : images) {
            map.putIfAbsent(img.getProduct().getId(), img.getImageUrl());
        }
        return map;
    }

    private int getMaxOrdersPerPackage() {
        return systemSettingRepository.findBySettingKey("MAX_ORDERS_PER_PACKAGE")
                .map(setting -> {
                    try {
                        return Integer.parseInt(setting.getSettingValue().trim());
                    } catch (Exception e) {
                        return 7;
                    }
                })
                .orElse(7);
    }
}
