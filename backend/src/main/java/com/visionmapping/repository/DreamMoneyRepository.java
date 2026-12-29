package com.visionmapping.repository;

import com.visionmapping.entity.DreamMoney;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DreamMoneyRepository extends JpaRepository<DreamMoney, Long> {

    List<DreamMoney> findByUserIdOrderByDreamId(Long userId);
}
