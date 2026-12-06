import React, { useMemo } from 'react';
import { InspectorTerritoryId } from '../../types/forest';
import { getTerritoryBoundaryGeoJson } from '../../services/territoryService';
import { ForestMap } from '../ForestMap';

interface TerritoryPickerMapProps {
  territoryId: InspectorTerritoryId;
  value: [number, number];
  onChange: (coords: [number, number]) => void;
  outsideWarningText: string;
}

export const TerritoryPickerMap: React.FC<TerritoryPickerMapProps> = ({
  territoryId,
  value,
  onChange,
  outsideWarningText,
}) => {
  const boundaryGeoJson = useMemo(() => getTerritoryBoundaryGeoJson(territoryId), [territoryId]);

  return (
    <ForestMap
      heightClass="h-[250px] sm:h-[270px]"
      incidentsOverride={[]}
      pilotBostanlykOnly={false}
      boundaryOverrideGeoJson={boundaryGeoJson}
      lockToBoundary={true}
      showFullControls={false}
      compactDefault={true}
      legendVariant="inspector"
      pickerCoords={value}
      pickerBoundaryTerritoryId={territoryId}
      pickerOutsideWarning={outsideWarningText}
      onPickCoordinate={onChange}
    />
  );
};
